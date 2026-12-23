// Image and sound uploads. The type is decided by the file's content, not its name.
import { writeFile, readdir, unlink } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';

export const MAX_FILE = 3 * 1024 * 1024;
const MAX_FILES = 20;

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

export function fileRoutes(app, { uploads, guard }) {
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
}
