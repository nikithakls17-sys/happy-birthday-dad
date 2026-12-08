// Database access. Everything (text, photos, voice notes) lives in Postgres,
// because Render's free web service disk is wiped on every restart.
//
// On Render, DATABASE_URL points at the free Render Postgres database.
// Locally, with no DATABASE_URL, an embedded Postgres (PGlite) is used instead,
// so you can run the site with nothing installed except Node.

import pg from 'pg';

const SCHEMA = [
  `create table if not exists messages (
     id          uuid primary key,
     created_at  timestamptz not null default now(),
     name        text not null,
     relation    text,
     message     text
   )`,
  `create index if not exists messages_created_idx on messages (created_at desc, id desc)`,
  `create table if not exists media (
     id          bigserial primary key,
     message_id  uuid not null references messages(id) on delete cascade,
     kind        text not null check (kind in ('photo', 'thumb', 'voice')),
     position    int  not null default 0,
     mime        text not null,
     width       int,
     height      int,
     size        int  not null,
     data        bytea not null
   )`,
  `create index if not exists media_message_idx on media (message_id, kind, position)`,
];

function connectPostgres(url) {
  // Render's *external* URLs need SSL; the internal one (used by render.yaml) does not.
  const needsSsl = /\.render\.com|sslmode=require/.test(url);
  const pool = new pg.Pool({
    connectionString: url,
    max: 5,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
  });
  pool.on('error', (err) => console.error('Postgres pool error', err));
  return {
    kind: 'postgres',
    query: (text, params) => pool.query(text, params),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await fn({ query: (t, p) => client.query(t, p) });
        await client.query('commit');
        return result;
      } catch (err) {
        await client.query('rollback').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

async function connectPglite() {
  const { PGlite } = await import('@electric-sql/pglite');
  const dir = process.env.PGLITE_DIR; // e.g. ./.localdb to keep data between local runs
  const lite = new PGlite(dir || undefined);
  await lite.waitReady;
  console.log(`Using embedded local database${dir ? ` in ${dir}` : ' (in memory — data is lost on restart)'}`);
  return {
    kind: 'pglite',
    query: (text, params) => lite.query(text, params),
    tx: (fn) => lite.transaction((tx) => fn({ query: (t, p) => tx.query(t, p) })),
  };
}

export async function connect() {
  const url = process.env.DATABASE_URL;
  const db = url ? connectPostgres(url) : await connectPglite();
  // The free database can take a moment to accept connections after a cold start.
  for (let attempt = 1; ; attempt += 1) {
    try {
      for (const stmt of SCHEMA) await db.query(stmt);
      return db;
    } catch (err) {
      if (attempt >= 10) throw err;
      console.warn(`Database not ready (attempt ${attempt}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

/** bytea comes back as a Buffer from pg and a Uint8Array from PGlite. */
export function toBuffer(data) {
  if (Buffer.isBuffer(data)) return data;
  return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
}

const MEDIA_JSON = `coalesce((
    select json_agg(json_build_object('id', x.id, 'kind', x.kind, 'pos', x.position, 'w', x.width, 'h', x.height, 'size', x.size)
                    order by x.position, x.kind)
    from media x where x.message_id = m.id
  ), '[]'::json) as media`;

export const MESSAGE_COLUMNS = `m.id::text as id, m.created_at, m.name, m.relation, m.message, ${MEDIA_JSON}`;

/** Turn a DB row into what the web page expects. */
export function shapeMessage(row) {
  const media = typeof row.media === 'string' ? JSON.parse(row.media) : row.media || [];
  const byPos = new Map();
  let voice = null;
  let bytes = 0;
  for (const x of media) {
    bytes += Number(x.size) || 0;
    if (x.kind === 'voice') { voice = x; continue; }
    const slot = byPos.get(x.pos) || {};
    if (x.kind === 'photo') slot.full = `/media/${x.id}`;
    if (x.kind === 'thumb') { slot.thumb = `/media/${x.id}`; slot.w = x.w; slot.h = x.h; }
    byPos.set(x.pos, slot);
  }
  const photos = [...byPos.entries()].sort((a, b) => a[0] - b[0]).map(([, p]) => p);
  return {
    id: row.id,
    created_at: new Date(row.created_at).toISOString(),
    name: row.name,
    relation: row.relation,
    message: row.message,
    photos,
    voice_path: voice ? `/media/${voice.id}` : null,
    bytes,
  };
}
