import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash } from 'node:crypto';
import { sanitize } from './config.js';

const hash = (s) => createHash('sha256').update(String(s)).digest('hex');

export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, keyhash TEXT UNIQUE NOT NULL,
      username TEXT NOT NULL DEFAULT '', config TEXT NOT NULL, created INTEGER NOT NULL)`);
  // databases from the first beta have no profile column
  if (!db.prepare('PRAGMA table_info(projects)').all().some((c) => c.name === 'profile')) {
    db.exec("ALTER TABLE projects ADD COLUMN profile TEXT NOT NULL DEFAULT ''");
  }
  if (!db.prepare('PRAGMA table_info(projects)').all().some((c) => c.name === 'paused')) {
    db.exec('ALTER TABLE projects ADD COLUMN paused INTEGER NOT NULL DEFAULT 0');
  }
  const row = (r) => r && { id: r.id, username: r.username, paused: !!r.paused, profile: r.profile ? JSON.parse(r.profile) : null, config: sanitize(JSON.parse(r.config)) };
  return {
    create() {
      const id = randomBytes(9).toString('base64url');
      const key = randomBytes(24).toString('base64url');
      db.prepare('INSERT INTO projects (id,keyhash,config,created) VALUES (?,?,?,?)')
        .run(id, hash(key), JSON.stringify(sanitize({})), Date.now());
      return { id, key };
    },
    get: (id) => row(db.prepare('SELECT * FROM projects WHERE id=?').get(String(id))),
    byKey: (key) => row(db.prepare('SELECT * FROM projects WHERE keyhash=?').get(hash(key))),
    setUsername: (id, u, profile) => db.prepare('UPDATE projects SET username=?, profile=?, paused=0 WHERE id=?')
      .run(u, profile ? JSON.stringify(profile) : '', id),
    setPaused: (id, paused) => db.prepare('UPDATE projects SET paused=? WHERE id=?').run(paused ? 1 : 0, id),
    setConfig(id, config) {
      const c = sanitize(config);
      db.prepare('UPDATE projects SET config=? WHERE id=?').run(JSON.stringify(c), id);
      return c;
    },
    close: () => db.close(),
  };
}
