// "Download everything": one ZIP with photos/, voice/, messages.csv and a printable messages.html.
import archiver from 'archiver';
import { toBuffer } from './db.js';

const EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac',
  'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav',
};

/** Safe for file names on Windows/Mac, but keeps Telugu letters. */
function slug(text) {
  return (text || '')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|#%&{}$!'`@+=,;[\]\u0000-\u001f]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40);
}

const formatDate = (d) => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
}).format(new Date(d));

const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export async function streamExport(db, res) {
  const { rows: messages } = await db.query(
    `select id::text as id, created_at, name, relation, message
       from messages order by created_at asc, id asc`,
  );
  const { rows: media } = await db.query(
    `select id::text as id, message_id::text as message_id, kind, position, mime
       from media where kind in ('photo', 'voice') order by position`,
  );
  const byMessage = new Map();
  for (const m of media) {
    if (!byMessage.has(m.message_id)) byMessage.set(m.message_id, []);
    byMessage.get(m.message_id).push(m);
  }

  // Work out every file name first (oldest message = 01).
  const pad = Math.max(2, String(messages.length).length);
  const files = []; // { mediaId, name }
  const entries = messages.map((m, i) => {
    const base = [String(i + 1).padStart(pad, '0'), slug(m.name) || 'guest', slug(m.relation)].filter(Boolean).join('_');
    const items = byMessage.get(m.id) || [];
    const photos = items.filter((x) => x.kind === 'photo').map((x, k) => {
      const name = `photos/${base}_${k + 1}.${EXT[x.mime] || 'jpg'}`;
      files.push({ mediaId: x.id, name });
      return name;
    });
    const v = items.find((x) => x.kind === 'voice');
    let voice = null;
    if (v) {
      voice = `voice/${base}.${EXT[v.mime] || 'webm'}`;
      files.push({ mediaId: v.id, name: voice });
    }
    return { ...m, number: i + 1, photos, voice };
  });

  const csv = [
    ['No', 'Date', 'Name', 'Relation', 'Message', 'Photos', 'Voice'].join(','),
    ...entries.map((e) => [
      e.number, formatDate(e.created_at), e.name, e.relation, e.message, e.photos.join('; '), e.voice,
    ].map(csvCell).join(',')),
  ].join('\r\n');

  const stamp = new Date().toISOString().slice(0, 10);
  res.set({
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="kishore-50-tribute-${stamp}.zip"`,
    'Cache-Control': 'no-store',
  });

  // Photos and audio are already compressed, so "store" keeps this fast and light on memory.
  const archive = archiver('zip', { store: true });
  archive.on('warning', (err) => console.warn('zip warning', err));
  archive.on('error', (err) => { console.error('zip error', err); res.destroy(err); });
  archive.pipe(res);

  // Wait for each entry to be written before reading the next file from the
  // database, so only one photo is held in memory at a time.
  const add = (data, name) => new Promise((resolve) => {
    archive.once('entry', resolve);
    archive.append(data, { name });
  });

  await add(`﻿${csv}`, 'messages.csv'); // BOM so Excel shows Telugu correctly
  await add(keepsakeHtml(entries), 'messages.html');
  for (const f of files) {
    const { rows: [row] } = await db.query('select data from media where id = $1', [f.mediaId]);
    if (row) await add(toBuffer(row.data), f.name);
  }
  await archive.finalize();
}

function keepsakeHtml(entries) {
  const cards = entries.map((e) => `
  <article class="msg">
    <header>
      <span class="num">${e.number}</span>
      <div>
        <h2 dir="auto">${esc(e.name)}</h2>
        ${e.relation ? `<p class="rel" dir="auto">${esc(e.relation)}</p>` : ''}
        <p class="date">${esc(formatDate(e.created_at))}</p>
      </div>
    </header>
    ${e.message ? `<p class="text" dir="auto">${esc(e.message)}</p>` : ''}
    ${e.photos.length ? `<div class="photos n${Math.min(e.photos.length, 3)}">${e.photos.map((p) => `<img src="${esc(p)}" alt="">`).join('')}</div>` : ''}
    ${e.voice ? `<p class="voice">🎙️ Voice message: <a href="${esc(e.voice)}">${esc(e.voice)}</a><br><audio controls preload="none" src="${esc(e.voice)}"></audio></p>` : ''}
  </article>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>50 Years of Kishore Kumar — Messages</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+Tammudu+2:wght@400;600;700&display=swap">
<style>
  /* Nirmala UI / Gautami are Windows' built-in Telugu fonts, used if you're offline. */
  body { margin: 0; font-family: 'Baloo Tammudu 2', 'Nirmala UI', 'Gautami', 'Noto Sans Telugu', 'Kohinoor Telugu', sans-serif;
         color: #2a1a0c; background: #fbf4e4; line-height: 1.7; }
  .page { max-width: 820px; margin: 0 auto; padding: 32px 20px 60px; }
  .cover { text-align: center; padding: 24px 0 28px; border-bottom: 3px double #a0522d; margin-bottom: 28px; }
  .cover svg { width: 110px; height: 78px; }
  .cover h1 { color: #8e1537; font-size: 2.4rem; margin: 6px 0 0; line-height: 1.2; }
  .cover p { margin: 6px 0 0; color: #5a4632; font-size: 1.1rem; }
  .msg { background: #fffdf8; border: 2px solid #e8d6b8; border-radius: 18px; padding: 18px 22px; margin: 0 0 22px;
         break-inside: avoid; page-break-inside: avoid; }
  .msg header { display: flex; gap: 14px; align-items: center; }
  .num { flex: none; width: 40px; height: 40px; border-radius: 50%; background: #ff9800; color: #2a1a0c;
         display: grid; place-items: center; font-weight: 700; }
  h2 { margin: 0; font-size: 1.45rem; color: #8e1537; line-height: 1.3; }
  .rel { margin: 0; color: #1f5e2c; font-weight: 600; }
  .date { margin: 0; color: #5a4632; font-size: .9rem; }
  .text { white-space: pre-wrap; font-size: 1.15rem; margin: 12px 0 0; }
  .photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
  .photos.n1 { grid-template-columns: 1fr; }
  .photos.n2 { grid-template-columns: 1fr 1fr; }
  .photos img { width: 100%; max-height: 9cm; object-fit: cover; border-radius: 8px; border: 3px solid #e7c58c; }
  .photos.n1 img { object-fit: contain; background: #f5ecd9; }
  .voice { margin: 12px 0 0; color: #7a0f3c; font-size: .95rem; }
  .voice audio { width: 100%; margin-top: 4px; }
  @media print {
    body { background: #fff; }
    .msg { border-color: #ccc; }
    .voice audio { display: none; }
    @page { margin: 14mm; }
  }
</style>
</head>
<body>
<div class="page">
  <div class="cover">
    <svg viewBox="0 0 120 84" aria-hidden="true">
      <ellipse cx="60" cy="76" rx="44" ry="7" fill="#9ccc8a"/>
      <path d="M60 72C34 74 13 60 6 42c21-3 44 10 54 30z" fill="#f8bbd0" stroke="#d81b60" stroke-width="1.6"/>
      <path d="M60 72c26 2 47-12 54-30-21-3-44 10-54 30z" fill="#f8bbd0" stroke="#d81b60" stroke-width="1.6"/>
      <path d="M60 70C39 63 28 42 32 20c15 8 26 27 28 50z" fill="#f48fb1" stroke="#d81b60" stroke-width="1.6"/>
      <path d="M60 70c21-7 32-28 28-50-15 8-26 27-28 50z" fill="#f48fb1" stroke="#d81b60" stroke-width="1.6"/>
      <path d="M60 4c13 17 13 45 0 66C47 49 47 21 60 4z" fill="#ec407a" stroke="#c2185b" stroke-width="1.6"/>
    </svg>
    <h1>50 Years of Kishore Kumar</h1>
    <p>కిషోర్ కుమార్ 50 వసంతాలు</p>
    <p>${entries.length} messages from family and friends</p>
  </div>
${cards}
</div>
</body>
</html>`;
}
