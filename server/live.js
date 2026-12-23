// Everything that lives while a project is open: sockets, counters and the TikTok subscription.
import { Session } from '../lib/session.js';

export function createLive(app, { store, hub }) {
  const live = new Map(); // project id -> { sockets, session, unsubscribe, username, status, timer }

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
    if (ev.type === 'chat') {
      send(p, { ...ev, topRank: p.session.rank(ev.user.id), follower: ev.follower || p.session.followers.has(ev.user.id) });
    }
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

  function close() {
    clearInterval(flush);
    clearInterval(sampler);
    for (const p of live.values()) clearTimeout(p.timer);
  }

  return { get: (id) => live.get(id), entry, watch, send, state, close };
}
