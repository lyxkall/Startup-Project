import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openStore } from './lib/store.js';
import { Hub } from './lib/hub.js';
import { lookupProfile } from './lib/profile.js';
import { createGuard } from './server/auth.js';
import { fileRoutes, MAX_FILE } from './server/files.js';
import { createLive } from './server/live.js';
import { apiRoutes } from './server/routes.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const WIDGETS = ['chat', 'alert', 'goal', 'top', 'viewers'];

export async function build({ dataDir = process.env.DATA_DIR || join(root, 'data'), hub, lookup = lookupProfile, logger = false } = {}) {
  const uploads = resolve(dataDir, 'uploads');
  mkdirSync(uploads, { recursive: true });
  const store = openStore(join(dataDir, 'app.db'));
  hub ??= new Hub({ maxRooms: Number(process.env.MAX_ROOMS) || 50, log: (m) => console.log(m) });
  const app = Fastify({ logger, trustProxy: process.env.TRUST_PROXY === '1', bodyLimit: 64 * 1024 });
  app.addHook('onSend', async (req, reply) => { reply.header('Referrer-Policy', 'no-referrer').header('X-Content-Type-Options', 'nosniff'); });
  await app.register(websocket, { options: { maxPayload: 2048 } });
  await app.register(multipart, { limits: { fileSize: MAX_FILE, files: 1 } });
  await app.register(fastifyStatic, { root: join(root, 'public') });
  await app.register(fastifyStatic, { root: join(root, 'node_modules', '@fontsource'), prefix: '/fonts/', decorateReply: false, index: false });
  await app.register(fastifyStatic, { root: uploads, prefix: '/uploads/', decorateReply: false, index: false });


  const live = createLive(app, { store, hub });
  const guard = createGuard(store);
  apiRoutes(app, { store, live, guard, lookup });
  fileRoutes(app, { uploads, guard });

  app.get('/overlay/:id/:widget', (req, reply) => {
    if (!WIDGETS.includes(req.params.widget) || !store.get(req.params.id)) return reply.code(404).send('Not found');
    return reply.sendFile('overlay.html');
  });

  app.addHook('onClose', async () => {
    live.close();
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
