// The dashboard's API.
import { cleanUsername, ALERTS } from '../lib/config.js';
import { Session } from '../lib/session.js';

export function apiRoutes(app, { store, live, guard, lookup }) {
  const created = new Map();
  app.post('/api/projects', async (req, reply) => {
    const now = Date.now();
    const recent = (created.get(req.ip) ?? []).filter((t) => now - t < 3600000);
    if (recent.length >= 10) return reply.code(429).send({ error: 'rate_limit' });
    created.set(req.ip, [...recent, now]);
    return store.create();
  });

  app.get('/api/me', guard, async (req) => req.project);

  app.put('/api/me/config', guard, async (req) => {
    const config = store.setConfig(req.project.id, req.body);
    const p = live.get(req.project.id);
    if (p) live.send(p, { type: 'config', config });
    return config;
  });

  app.put('/api/me/username', guard, async (req, reply) => {
    const raw = String(req.body?.username ?? '');
    const username = cleanUsername(raw);
    if (raw && !username) return reply.code(400).send({ error: 'bad_username' });
    const profile = username ? await lookup(username) : null;
    if (profile?.found === false) return reply.code(404).send({ error: 'user_not_found' });
    store.setUsername(req.project.id, username, profile);
    live.watch(req.project.id, username);
    return { username, profile };
  });

  app.put('/api/me/connection', guard, async (req) => {
    const on = req.body?.on === true;
    store.setPaused(req.project.id, !on);
    live.watch(req.project.id, on ? req.project.username : '');
    return { paused: !on };
  });

  app.get('/api/me/stats', guard, async (req) => (live.get(req.project.id)?.session ?? new Session()).report());

  app.post('/api/me/reset', guard, async (req) => {
    const p = live.entry(req.project.id);
    p.session.reset();
    live.send(p, live.state(p));
    return { ok: true };
  });

  // Test events never touch the real counters.
  app.post('/api/me/test', guard, async (req, reply) => {
    const type = req.body?.type;
    const p = live.entry(req.project.id);
    const u = { id: 'test', name: 'Penonton Tes', avatar: '' };
    if (type === 'chat') live.send(p, { type: 'chat', user: u, text: 'Halo, ini pesan tes dari Stream Project', mod: true, sub: false, test: true });
    else if (ALERTS.includes(type)) {
      const count = type === 'like' ? req.project.config.alerts.like.every : 3;
      const m = type === 'likeTarget' ? req.project.config.likeMilestones[Number(req.body.index) || 0] : null;
      live.send(p, { type: 'alert', alert: { type, user: u, gift: 'Rose', coins: type === 'bigGift' ? 1000 : 3,
        count: m?.value ?? (type === 'likeTarget' ? 1000 : count), text: m?.text, image: m?.image } });
    } else return reply.code(400).send({ error: 'bad_type' });
    return { ok: true, listeners: p.sockets.size };
  });
}
