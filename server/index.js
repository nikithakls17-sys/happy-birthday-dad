// 50 Years of Kishore Kumar — web server + API.
// Serves the page from /public, stores everything in Postgres.
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { connect, toBuffer, MESSAGE_COLUMNS, shapeMessage } from './db.js';
import { streamExport } from './export.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8765;
const MAX_PHOTOS = 100;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});

// Start listening straight away (so Render sees the service is up), connect to the DB in the background.
let db = null;
const ready = connect().then((d) => { db = d; console.log(`Database ready (${d.kind})`); });
ready.catch((err) => { console.error('Could not connect to the database', err); process.exit(1); });
const withDb = (handler) => async (req, res, next) => {
  try {
    await ready;
    await handler(req, res, next);
  } catch (err) {
    next(err);
  }
};

/* ---------------- public API ---------------- */

app.get('/api/health', withDb(async (req, res) => {
  await db.query('select 1');
  res.set('Cache-Control', 'no-store').json({ ok: true });
}));

const intParam = (v, def, max) => Math.min(Math.max(parseInt(v, 10) || def, 0), max);

app.get('/api/messages', withDb(async (req, res) => {
  const offset = intParam(req.query.offset, 0, 1e6);
  const limit = Math.max(1, intParam(req.query.limit, 12, 50));
  const [{ rows }, { rows: [count] }] = await Promise.all([
    db.query(`select ${MESSAGE_COLUMNS} from messages m order by m.created_at desc, m.id desc offset $1 limit $2`, [offset, limit]),
    db.query('select count(*)::int as n from messages'),
  ]);
  res.set('Cache-Control', 'no-store').json({ rows: rows.map(publicMessage), total: count.n });
}));

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

app.get('/api/messages/:id', withDb(async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not found' });
  const { rows: [row] } = await db.query(`select ${MESSAGE_COLUMNS} from messages m where m.id = $1`, [req.params.id]);
  if (!row) return res.status(404).json({ error: 'not found' });
  res.set('Cache-Control', 'no-store').json(publicMessage(row));
}));

// Every photo, newest message first — for the gallery at the top of the scroll.
app.get('/api/photos', withDb(async (req, res) => {
  const offset = intParam(req.query.offset, 0, 1e6);
  const limit = Math.max(1, intParam(req.query.limit, 9, 60));
  const { rows } = await db.query(
    `select p.id::text as full_id, t.id::text as thumb_id, t.width, t.height, p.position,
            m.id::text as message_id, m.name
       from media p
       join messages m on m.id = p.message_id
       left join media t on t.message_id = p.message_id and t.kind = 'thumb' and t.position = p.position
      where p.kind = 'photo'
      order by m.created_at desc, m.id desc, p.position
      offset $1 limit $2`,
    [offset, limit + 1],
  );
  const more = rows.length > limit;
  res.set('Cache-Control', 'no-store').json({
    items: rows.slice(0, limit).map((r, i) => ({
      full: `/media/${r.full_id}`,
      thumb: r.thumb_id ? `/media/${r.thumb_id}` : `/media/${r.full_id}`,
      w: r.width, h: r.height,
      message_id: r.message_id,
      name: r.name,
      index: r.position,
    })),
    nextCursor: more ? offset + limit : null,
  });
}));

// Photos and voice notes. Supports Range requests, which iPhones need to play audio.
app.get('/media/:id', withDb(async (req, res) => {
  if (!/^\d{1,18}$/.test(req.params.id)) return res.sendStatus(404);
  const { rows: [row] } = await db.query('select mime, data from media where id = $1', [req.params.id]);
  if (!row) return res.sendStatus(404);
  const buf = toBuffer(row.data);
  res.set({
    'Content-Type': row.mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
    'Content-Disposition': 'inline',
  });
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : buf.length - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : buf.length - 1;
    start = Math.max(0, start);
    end = Math.min(end, buf.length - 1);
    if (start > end) return res.status(416).set('Content-Range', `bytes */${buf.length}`).end();
    res.status(206).set({ 'Content-Range': `bytes ${start}-${end}/${buf.length}`, 'Content-Length': end - start + 1 });
    return res.end(buf.subarray(start, end + 1));
  }
  res.set('Content-Length', buf.length).end(buf);
}));

/* ---------------- adding a message ---------------- */

const upload = multer({
  storage: multer.memoryStorage(), // never touches disk
  limits: { fileSize: 15 * 1024 * 1024, files: MAX_PHOTOS * 2 + 1, fields: 20, fieldSize: 64 * 1024 },
});
const uploadFields = upload.fields([
  { name: 'photo', maxCount: MAX_PHOTOS },
  { name: 'thumb', maxCount: MAX_PHOTOS },
  { name: 'voice', maxCount: 1 },
]);

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const AUDIO_TYPES = new Set(['audio/webm', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/mpeg', 'audio/wav']);
const baseType = (t) => String(t || '').split(';')[0].trim().toLowerCase();

// Gentle per-visitor limit so a misbehaving script can't fill the free database.
const recentPosts = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (recentPosts.get(ip) || []).filter((t) => now - t < 3600e3);
  list.push(now);
  recentPosts.set(ip, list);
  return list.length > 30;
}

const clean = (v, max) => {
  const s = typeof v === 'string' ? v.normalize('NFC').trim() : '';
  return s ? s.slice(0, max) : null;
};

app.post('/api/messages', (req, res, next) => uploadFields(req, res, (err) => {
  if (err) return res.status(413).json({ error: err.message });
  next();
}), withDb(async (req, res) => {
  if (req.body.website) return res.status(400).json({ error: 'rejected' }); // spam trap
  if (tooMany(req.ip)) return res.status(429).json({ error: 'Too many messages, please try later.' });

  const name = clean(req.body.name, 80);
  const relation = clean(req.body.relation, 80);
  const message = clean(req.body.message, 5000);
  const photos = req.files?.photo || [];
  const thumbs = req.files?.thumb || [];
  const voice = req.files?.voice?.[0] || null;
  let meta = [];
  try { meta = JSON.parse(req.body.photoMeta || '[]'); } catch { /* ignore */ }

  if (!name) return res.status(400).json({ error: 'Name is required.' });
  if (!message && !photos.length && !voice) return res.status(400).json({ error: 'Message is empty.' });
  if (thumbs.length && thumbs.length !== photos.length) return res.status(400).json({ error: 'Photo/thumbnail mismatch.' });
  for (const f of [...photos, ...thumbs]) {
    if (!IMAGE_TYPES.has(baseType(f.mimetype))) return res.status(400).json({ error: 'Unsupported photo type.' });
  }
  if (voice && !AUDIO_TYPES.has(baseType(voice.mimetype))) return res.status(400).json({ error: 'Unsupported audio type.' });

  const id = crypto.randomUUID();
  const insertMedia = 'insert into media (message_id, kind, position, mime, width, height, size, data) values ($1, $2, $3, $4, $5, $6, $7, $8)';
  const dim = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : null);

  await db.tx(async (q) => {
    await q.query('insert into messages (id, name, relation, message) values ($1, $2, $3, $4)', [id, name, relation, message]);
    for (let i = 0; i < photos.length; i += 1) {
      const p = photos[i];
      await q.query(insertMedia, [id, 'photo', i, baseType(p.mimetype), null, null, p.size, p.buffer]);
      const t = thumbs[i];
      if (t) await q.query(insertMedia, [id, 'thumb', i, baseType(t.mimetype), dim(meta[i]?.w), dim(meta[i]?.h), t.size, t.buffer]);
    }
    if (voice) await q.query(insertMedia, [id, 'voice', 0, baseType(voice.mimetype), null, null, voice.size, voice.buffer]);
  });

  const { rows: [row] } = await db.query(`select ${MESSAGE_COLUMNS} from messages m where m.id = $1`, [id]);
  res.status(201).json(publicMessage(row));
}));

function publicMessage(row) {
  const { bytes, ...m } = shapeMessage(row);
  return m;
}

/* ---------------- admin (password protected) ---------------- */

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function requireAdmin(req, res, next) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return res.status(503).type('text').send('Admin is turned off. Set the ADMIN_PASSWORD environment variable on Render.');
  const [scheme, encoded] = (req.headers.authorization || '').split(' ');
  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const given = decoded.slice(decoded.indexOf(':') + 1);
    if (crypto.timingSafeEqual(sha(given), sha(password))) return next();
  }
  // Slow down password guessing a little.
  setTimeout(() => {
    res.set('WWW-Authenticate', 'Basic realm="Kishore 50 admin", charset="UTF-8"')
      .status(401).type('text').send('Password needed.');
  }, 600);
}

app.use('/admin', requireAdmin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.get('/admin', (req, res) => res.sendFile(path.join(ROOT, 'admin.html')));

app.get('/admin/api/messages', withDb(async (req, res) => {
  const { rows } = await db.query(`select ${MESSAGE_COLUMNS} from messages m order by m.created_at desc, m.id desc`);
  let dbSize = null;
  try {
    const { rows: [s] } = await db.query('select pg_database_size(current_database())::bigint::text as bytes');
    dbSize = Number(s.bytes);
  } catch { /* not available locally */ }
  res.json({ messages: rows.map(shapeMessage), dbSize });
}));

app.delete('/admin/api/messages/:id', withDb(async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not found' });
  const { rowCount } = await db.query('delete from messages where id = $1', [req.params.id]);
  res.json({ deleted: rowCount });
}));

app.get('/admin/export.zip', withDb(async (req, res) => {
  await streamExport(db, res);
}));

/* ---------------- the page itself ---------------- */

app.use(express.static(path.join(ROOT, '..', 'public'), { extensions: ['html'] }));

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return res.destroy();
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, () => console.log(`Listening on http://localhost:${PORT}`));
