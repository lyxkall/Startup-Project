import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import { mkdirSync } from 'node:fs';
import { writeFile, readdir, unlink } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openStore } from './lib/store.js';
import { Hub } from './lib/hub.js';
import { Session } from './lib/session.js';
import { cleanUsername, ALERTS } from './lib/config.js';
import { lookupProfile } from './lib/profile.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const MAX_FILE = 3 * 1024 * 1024;
const MAX_FILES = 20;
const WIDGETS = ['chat', 'alert', 'goal', 'top', 'viewers'];

function fileType(b) {
  const at = (o, s) => b.subarray(o, o + s.length).toString('latin1') === s;
  if (at(0, '\x89PNG')) return 'png';
  if (at(0, '\xff\xd8\xff')) return 'jpg';
  if (at(0, 'GIF8')) return 'gif';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'webp';
  if (at(0, 'RIFF') && at(8, 'WAVE')) return 'wav';
  if (at(0, 'OggS')) return 'ogg';
  if (at(0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'mp3';
  return null;
}

export async function build({ dataDir = process.env.DATA_DIR || join(root, 'data'), hub, lookup = lookupProfile, logger = false } = {}) {
  const uploads = resolve(dataDir, 'uploads');
  mkdirSync(uploads, { recursive: true });
  const store = openStore(join(dataDir, 'app.db'));
  hub ??= new Hub({ maxRooms: Number(process.env.MAX_ROOMS) || 50, log: (m) => console.log(m) });
  const app = Fastify({ logger, trustProxy: process.env.TRUST_PROXY === '1', bodyLimit: 64 * 1024 });
  const live = new Map(); // project id -> { sockets, session, unsubscribe, username, status, timer }

  app.addHook('onSend', async (req, reply) => { reply.header('Referrer-Policy', 'no-referrer').header('X-Content-Type-Options', 'nosniff'); });
  await app.register(websocket, { options: { maxPayload: 2048 } });
  await app.register(multipart, { limits: { fileSize: MAX_FILE, files: 1 } });
  await app.register(fastifyStatic, { root: join(root, 'public') });
  await app.register(fastifyStatic, { root: uploads, prefix: '/uploads/', decorateReply: false, index: false });

  const send = (p, msg) => {
    const data = JSON.stringify(msg);
    for (const s of p.sockets) if (s.readyState === 1 && s.bufferedAmount < 1e6) s.send(data);
  };
  const state = (p) => ({ type: 'state', ...p.session.snapshot() });

  function entry(id) {
    let p = live.get(id);
    if (!p) live.set(id, p = { sockets: new Set(), session: new Session(), username: '', status: 'idle' });
    clearTimeout(p.timer);
    return p;
  }

  function handle(id, p, ev) {
    if (ev.type === 'status') { p.status = ev.state; return send(p, ev); }
    const project = store.get(id);
    if (!project) return;
    const alerts = p.session.apply(ev, project.config);
    if (ev.type === 'chat') send(p, ev);
    for (const alert of alerts) send(p, { type: 'alert', alert });
    if (ev.type !== 'chat' && ev.type !== 'share') p.dirty = true;
  }

  // Likes arrive very often; push counters at most twice a second.
  const flush = setInterval(() => {
    for (const p of live.values()) if (p.dirty) { p.dirty = false; send(p, state(p)); }
  }, 500);

  const sampler = setInterval(() => {
    for (const p of live.values()) if (p.status === 'connected') p.session.sample();
  }, 15000);

  function watch(id, username) {
    const p = entry(id);
    if (p.username === username && (p.unsubscribe || !username)) return p;
    p.unsubscribe?.();
    p.unsubscribe = null;
    if (username && p.account !== username) { p.session.reset(); send(p, state(p)); p.account = username; }
    p.username = username;
    p.status = 'idle';
    if (username && p.sockets.size) p.unsubscribe = hub.subscribe(username, (ev) => handle(id, p, ev));
    else send(p, { type: 'status', state: 'idle' });
    return p;
  }

  app.get('/ws', { websocket: true }, (socket, req) => {
    const project = store.get(req.query.id);
    if (!project) return socket.close(4004, 'unknown project');
    const p = entry(project.id);
    if (p.sockets.size >= 20) return socket.close(4029, 'too many connections');
    p.sockets.add(socket);
    socket.send(JSON.stringify({ type: 'config', config: project.config }));
    socket.send(JSON.stringify(state(p)));
    socket.send(JSON.stringify({ type: 'status', state: p.status }));
    watch(project.id, project.paused ? '' : project.username);
    socket.on('error', () => {});
    socket.on('close', () => {
      p.sockets.delete(socket);
      if (p.sockets.size) return;
      p.unsubscribe?.();
      p.unsubscribe = null;
      // keep counters for a while so an OBS refresh does not zero the goals
      p.timer = setTimeout(() => live.delete(project.id), 6 * 3600 * 1000).unref();
    });
  });

  const created = new Map();
  app.post('/api/projects', async (req, reply) => {
    const now = Date.now();
    const recent = (created.get(req.ip) ?? []).filter((t) => now - t < 3600000);
    if (recent.length >= 10) return reply.code(429).send({ error: 'rate_limit' });
    created.set(req.ip, [...recent, now]);
    return store.create();
  });

  const auth = async (req, reply) => {
    req.project = store.byKey(req.headers['x-edit-key'] ?? '');
    if (!req.project) return reply.code(401).send({ error: 'bad_key' });
  };
  const guard = { preHandler: auth };

  app.get('/api/me', guard, async (req) => req.project);

  app.put('/api/me/config', guard, async (req) => {
    const config = store.setConfig(req.project.id, req.body);
    const p = live.get(req.project.id);
    if (p) send(p, { type: 'config', config });
    return config;
  });

  app.put('/api/me/username', guard, async (req, reply) => {
    const raw = String(req.body?.username ?? '');
    const username = cleanUsername(raw);
    if (raw && !username) return reply.code(400).send({ error: 'bad_username' });
    const profile = username ? await lookup(username) : null;
    if (profile?.found === false) return reply.code(404).send({ error: 'user_not_found' });
    store.setUsername(req.project.id, username, profile);
    watch(req.project.id, username);
    return { username, profile };
  });

  app.put('/api/me/connection', guard, async (req) => {
    const on = req.body?.on === true;
    store.setPaused(req.project.id, !on);
    watch(req.project.id, on ? req.project.username : '');
    return { paused: !on };
  });

  app.get('/api/me/stats', guard, async (req) => (live.get(req.project.id)?.session ?? new Session()).report());

  app.post('/api/me/reset', guard, async (req) => {
    const p = entry(req.project.id);
    p.session.reset();
    send(p, state(p));
    return { ok: true };
  });

  // Test events never touch the real counters.
  app.post('/api/me/test', guard, async (req, reply) => {
    const type = req.body?.type;
    const p = entry(req.project.id);
    const u = { id: 'test', name: 'Penonton Tes', avatar: '' };
    if (type === 'chat') send(p, { type: 'chat', user: u, text: 'Halo, ini pesan tes dari Stream Project', mod: true, sub: false });
    else if (ALERTS.includes(type)) {
      const count = type === 'like' ? req.project.config.alerts.like.every : 3;
      const m = type === 'likeTarget' ? req.project.config.likeMilestones[Number(req.body.index) || 0] : null;
      send(p, { type: 'alert', alert: { type, user: u, gift: 'Rose', coins: type === 'bigGift' ? 1000 : 3,
        count: m?.value ?? (type === 'likeTarget' ? 1000 : count), text: m?.text, image: m?.image } });
    } else return reply.code(400).send({ error: 'bad_type' });
    return { ok: true, listeners: p.sockets.size };
  });

  const mine = async (id) => (await readdir(uploads)).filter((f) => f.startsWith(`${id}.`));
  app.get('/api/me/files', guard, async (req) => (await mine(req.project.id)).map((f) => `/uploads/${f}`));

  app.post('/api/me/files', guard, async (req, reply) => {
    const part = await req.file();
    if (!part) return reply.code(400).send({ error: 'no_file' });
    const buf = await part.toBuffer(); // throws 413 when over the limit
    const ext = fileType(buf);
    if (!ext) return reply.code(415).send({ error: 'bad_type' });
    if ((await mine(req.project.id)).length >= MAX_FILES) return reply.code(409).send({ error: 'too_many' });
    const name = `${req.project.id}.${randomBytes(6).toString('hex')}.${ext}`;
    await writeFile(join(uploads, name), buf);
    return { url: `/uploads/${name}` };
  });

  app.delete('/api/me/files/:name', guard, async (req, reply) => {
    if (!(await mine(req.project.id)).includes(req.params.name)) return reply.code(404).send({ error: 'not_found' });
    await unlink(join(uploads, req.params.name));
    return { ok: true };
  });

  app.get('/overlay/:id/:widget', (req, reply) => {
    if (!WIDGETS.includes(req.params.widget) || !store.get(req.params.id)) return reply.code(404).send('Not found');
    return reply.sendFile('overlay.html');
  });

  app.addHook('onClose', async () => {
    clearInterval(flush);
    clearInterval(sampler);
    for (const p of live.values()) clearTimeout(p.timer);
    hub.shutdown();
    store.close();
  });
  return app;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const app = await build();
  const port = Number(process.env.PORT) || 3000;
  await app.listen({ port, host: process.env.HOST || '0.0.0.0' });
  console.log(`Stream Project (BETA) → http://localhost:${port}`);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => app.close().then(() => process.exit(0)));
}
