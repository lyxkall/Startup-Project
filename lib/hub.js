// One TikTok connection per username, shared by every project watching it.
import { TikTokLiveConnection, UserOfflineError, SignatureRateLimitError } from 'tiktok-live-connector';
import { normalize } from './normalize.js';

const KINDS = ['chat', 'gift', 'like', 'follow', 'share', 'subNotify', 'roomUser'];
const defaultFactory = (username) => new TikTokLiveConnection(username, {
  processInitialData: false,
  apiKey: process.env.SIGN_API_KEY || undefined,
});

export class Hub {
  constructor({ factory = defaultFactory, maxRooms = 50, grace = 30000, log = () => {} } = {}) {
    Object.assign(this, { factory, maxRooms, grace, log });
    this.rooms = new Map();
  }

  /** listener(event) receives normalized events and {type:'status'}. Returns an unsubscribe function. */
  subscribe(username, listener) {
    let room = this.rooms.get(username);
    if (!room) {
      if (this.rooms.size >= this.maxRooms) {
        listener({ type: 'status', state: 'full' });
        return () => {};
      }
      room = { username, listeners: new Set(), status: 'connecting', fails: 0, seen: new Set() };
      this.rooms.set(username, room);
      this.connect(room);
    }
    clearTimeout(room.closeTimer);
    room.listeners.add(listener);
    listener({ type: 'status', state: room.status });
    return () => {
      room.listeners.delete(listener);
      if (!room.listeners.size) room.closeTimer = setTimeout(() => this.close(room), this.grace);
    };
  }

  emit(room, ev) { for (const fn of room.listeners) fn(ev); }

  status(room, state) {
    room.status = state;
    this.emit(room, { type: 'status', state });
  }

  async connect(room) {
    if (room.closed) return;
    this.status(room, 'connecting');
    const conn = this.factory(room.username);
    room.conn = conn;
    const current = () => !room.closed && room.conn === conn;
    for (const kind of KINDS) {
      conn.on(kind, (data) => {
        if (!current()) return;
        const id = data.common?.msgId;
        // follow and share are derived from the same social message, so key by kind too
        if (id && id !== '0') {
          const key = `${kind}:${id}`;
          if (room.seen.has(key)) return;
          room.seen.add(key);
          if (room.seen.size > 2000) room.seen.delete(room.seen.values().next().value);
        }
        const ev = normalize(kind, data);
        if (ev) this.emit(room, ev);
      });
    }
    conn.on('error', (e) => this.log(`[${room.username}] ${e?.info || e?.message || e}`));
    conn.on('streamEnd', () => { if (current()) this.retry(room, conn, 'offline', 60000); });
    conn.on('disconnected', () => { if (current()) this.retry(room, conn, 'reconnecting'); });
    try {
      await conn.connect();
      if (!current()) return conn.disconnect();
      room.fails = 0;
      this.status(room, 'connected');
    } catch (e) {
      if (!current()) return;
      this.log(`[${room.username}] connect failed: ${e?.message || e}`);
      if (e instanceof UserOfflineError) this.retry(room, conn, 'offline', 60000);
      else if (e instanceof SignatureRateLimitError) this.retry(room, conn, 'ratelimit', 120000);
      else this.retry(room, conn, 'error');
    }
  }

  retry(room, conn, state, delay) {
    room.conn = null;
    Promise.resolve(conn.disconnect()).catch(() => {});
    this.status(room, state);
    delay ??= Math.min(60000, 5000 * 2 ** room.fails++);
    clearTimeout(room.retryTimer);
    room.retryTimer = setTimeout(() => this.connect(room), delay);
  }

  close(room) {
    room.closed = true;
    clearTimeout(room.retryTimer);
    clearTimeout(room.closeTimer);
    Promise.resolve(room.conn?.disconnect()).catch(() => {});
    this.rooms.delete(room.username);
  }

  shutdown() { for (const room of [...this.rooms.values()]) this.close(room); }
}
