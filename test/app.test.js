import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../server.js';
import { Hub } from '../lib/hub.js';
import { sanitize, cleanUsername } from '../lib/config.js';
import { normalize } from '../lib/normalize.js';
import { fromApiLive } from '../lib/profile.js';
import { Session } from '../lib/session.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('config rejects unsafe values', () => {
  const c = sanitize({ theme: 'x', fontSize: 999, colors: { accent: 'red;}' }, alerts: { gift: { image: 'javascript:alert(1)', sound: '/uploads/../app.db' } } });
  assert.equal(c.styles.top.theme, 'minimal');
  assert.equal(c.styles.top.fontSize, 48);
  assert.equal(c.styles.top.accent, '');
  assert.equal(c.alerts.gift.image, '/assets/gift.svg');
  assert.equal(c.alerts.gift.sound, 'chime');
  assert.equal(cleanUsername('https://www.tiktok.com/@Some.User/live'), 'some.user');
  assert.equal(cleanUsername('bad name'), '');
});

test('streak gifts count only once, at the end', () => {
  const d = { gift: { type: 1, diamondCount: 5, name: 'Rose' }, repeatCount: 4, user: { id: '1' } };
  assert.equal(normalize('gift', { ...d, repeatEnd: 0 }), null);
  assert.equal(normalize('gift', { ...d, repeatEnd: 1 }).coins, 20);
});

test('end to end with a fake TikTok connection', async () => {
  const conns = [];
  const hub = new Hub({ grace: 50, factory: () => {
    const c = Object.assign(new EventEmitter(), { connect: async () => {}, disconnect: async () => { c.closed = true; } });
    conns.push(c);
    return c;
  } });
  const app = await build({ dataDir: mkdtempSync(join(tmpdir(), 'sp-')), hub,
    lookup: async (u) => ({ found: u !== 'nobody', nickname: 'Tester', avatar: '', live: false }) });
  await app.listen({ port: 0 });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, method, key, body) => {
    const r = await fetch(base + path, { method, headers: { 'x-edit-key': key ?? '', ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  for (const path of ['/', '/dashboard/main.js', '/widgets/main.js', '/widgets/chat.js', '/dashboard/pages/chat/index.js', '/shared/common.js', '/i18n/index.js', '/styles/themes.css', '/assets/gift.svg']) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  }
  const a = (await call('/api/projects', 'POST')).body;
  const b = (await call('/api/projects', 'POST')).body;
  assert.equal((await call('/api/me', 'GET', 'wrong')).status, 401);
  await call('/api/me/username', 'PUT', a.key, { username: '@tester' });
  await call('/api/me/username', 'PUT', b.key, { username: 'tester' });

  assert.equal((await call('/api/me/username', 'PUT', a.key, { username: 'nobody' })).status, 404);
  const me = (await call('/api/me', 'GET', a.key)).body;
  assert.equal((await call('/api/me/stats', 'GET', 'wrong')).status, 401);
  assert.equal(me.username, 'tester', 'rejected lookup keeps the old username');
  assert.equal(me.profile.nickname, 'Tester');

  const got = [];
  const open = async (id, sink) => {
    const ws = new WebSocket(`${base.replace('http', 'ws')}/ws?id=${id}`);
    ws.onmessage = (e) => sink.push(JSON.parse(e.data));
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    return ws;
  };
  const w1 = await open(a.id, got);
  const w2 = await open(b.id, []);
  await wait(50);
  assert.equal(conns.length, 1, 'one shared TikTok connection');

  const user = { id: '7', nickname: 'Budi' };
  const c = conns[0];
  c.emit('chat', { user, content: 'halo', common: { msgId: '1' } });
  c.emit('chat', { user, content: 'halo', common: { msgId: '1' } });
  c.emit('follow', { user });
  c.emit('follow', { user });
  c.emit('share', { user });
  c.emit('like', { user, count: 150 });
  c.emit('gift', { user, gift: { type: 2, diamondCount: 1000, name: 'Galaxy' }, repeatCount: 1 });
  c.emit('subNotify', { user });
  c.emit('roomUser', { total: '42' });
  await wait(700);

  assert.equal(got.filter((m) => m.type === 'chat').length, 1);
  assert.deepEqual(got.filter((m) => m.type === 'alert').map((m) => m.alert.type), ['follow', 'share', 'like', 'bigGift']);
  const last = got.filter((m) => m.type === 'state').at(-1);
  assert.deepEqual(last.totals, { like: 150, follow: 1, share: 1, subscribe: 1, gift: 1000 });
  assert.equal(last.viewers, 42);
  assert.equal(last.top[0].user.name, 'Budi');

  const stats = (await call('/api/me/stats', 'GET', a.key)).body;
  assert.equal(stats.topLikes[0].likes, 150);
  assert.equal(stats.top[0].coins, 1000);

  // uploads: fake image is refused, a real PNG header is accepted
  const up = async (bytes) => {
    const f = new FormData();
    f.append('file', new Blob([bytes]), 'x.png');
    return fetch(`${base}/api/me/files`, { method: 'POST', headers: { 'x-edit-key': a.key }, body: f });
  };
  assert.equal((await up('<svg onload=alert(1)>')).status, 415);
  const ok = await up(Buffer.from('89504e470d0a1a0a00000000', 'hex'));
  assert.equal(ok.status, 200);
  const name = (await ok.json()).url.split('/').pop();
  assert.equal((await call(`/api/me/files/${name}`, 'DELETE', b.key)).status, 404);
  assert.equal((await up(Buffer.alloc(4 * 1024 * 1024))).status, 413);

  assert.equal((await call('/api/me/connection', 'PUT', a.key, { on: false })).body.paused, true);
  assert.equal((await call('/api/me', 'GET', a.key)).body.username, 'tester', 'disconnect keeps the username');
  c.emit('disconnected');
  await wait(50);
  w1.close(); w2.close();
  await wait(200);
  assert.equal(hub.rooms.size, 0, 'connection released when nobody watches');
  await app.close();
});

test('profile lookup and old silent sound setting', () => {
  const p = fromApiLive({ statusCode: 0, data: { user: { nickname: 'A', avatarThumb: 'https://x/a.jpg' }, liveRoom: { status: 2 } } });
  assert.equal(p.live, true);
  assert.equal(fromApiLive({ statusCode: 1, message: 'user_not_found' }).found, false);
  assert.equal(sanitize({ alerts: { gift: { sound: '' } } }).alerts.gift.soundOn, false);
});

test('custom like targets fire once when crossed', () => {
  const config = sanitize({ likeMilestones: [{ value: 100, text: 'seratus' }, { value: 300 }] });
  const session = new Session();
  const like = (count) => session.apply({ type: 'like', count, user: { id: '1' } }, config).filter((a) => a.type === 'likeTarget').map((a) => a.count);
  assert.deepEqual(like(99), []);
  assert.deepEqual(like(1), [100]);
  assert.deepEqual(like(500), [300]);
  assert.deepEqual(like(500), []);
});

test('settings from earlier betas carry over to every overlay', () => {
  const c = sanitize({ theme: 'neon', fontSize: 22, colors: { accent: '#112233' }, alerts: { volume: 50, gift: { text: 'hai', textColor: '#445566' } } });
  assert.equal(c.styles.top.theme, 'neon');
  assert.equal(c.styles.follow.accent, '#112233');
  assert.equal(c.styles.gift.text, '#445566');
  assert.equal(c.alerts.gift.text, 'hai');
  assert.equal(c.alerts.gift.volume, 50);
  assert.deepEqual(sanitize(c), c, 'saving again changes nothing');
});

test('each overlay keeps its own look', () => {
  const c = sanitize(sanitize({}));
  c.styles.follow.theme = 'retro';
  const saved = sanitize(c);
  assert.equal(saved.styles.follow.theme, 'retro');
  assert.equal(saved.styles.gift.theme, 'minimal');
});

test('chat audience data and per-theme settings', () => {
  const m = normalize('chat', { content: 'hi', user: { id: '1', fansClub: { data: { level: 7 } }, payGrade: { level: 12 } },
    userIdentity: { isFollowerOfAnchor: true, isMutualFollowingWithAnchor: true } });
  assert.deepEqual([m.follower, m.friend, m.teamLevel, m.gifterLevel], [true, true, 7, 12]);
  const c = sanitize({ chatStyles: { neko: { fontSize: 22, text: '#123456' }, neon: { text: 'red;x' } } });
  assert.equal(c.chatStyles.neko.fontSize, 22);
  assert.equal(c.chatStyles.neko.text, '#123456');
  assert.equal(c.chatStyles.neon.text, '');
  assert.equal(c.chat.audience.all, true);
  assert.deepEqual(sanitize(c), c);
});

test('goals: defaults, older settings carry over, unsafe values are dropped', () => {
  const c = sanitize({ goals: { like: { title: 'Ayo', target: 900, barHeight: 14, showPercent: false } } });
  assert.deepEqual([c.goals.like.title, c.goals.like.target, c.goals.like.barHeight, c.goals.like.showPercent], ['Ayo', 900, 40, true]);
  assert.equal(c.goals.subscribe.titleColor, '#6b21a8');
  const bad = sanitize({ goals: { share: { bg: 'red;x', font: 'x', whenReached: 'boom' } } });
  assert.deepEqual([bad.goals.share.bg, bad.goals.share.font, bad.goals.share.whenReached], ['#ffffff', 'passion', 'increase']);
  c.goals.viewers.font = 'orbitron';
  c.goals.viewers.barHeight = 20;
  assert.deepEqual(sanitize(c), c);
});
