// End-to-end check of the API against the embedded local database.
// Starts the server on a spare port, runs through every endpoint, then stops it.
//   npm test
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://localhost:${PORT}`;
const PASSWORD = 'test-pass';
const auth = { Authorization: `Basic ${Buffer.from(`admin:${PASSWORD}`).toString('base64')}` };

const server = spawn(process.execPath, ['server/index.js'], {
  env: { ...process.env, PORT: String(PORT), ADMIN_PASSWORD: PASSWORD, DATABASE_URL: '', PGLITE_DIR: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
server.stdout.on('data', (d) => { log += d; });
server.stderr.on('data', (d) => { log += d; });

const ok = (msg) => console.log(`  ✓ ${msg}`);

async function waitForHealth() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not start\n${log}`);
}

// A tiny real JPEG (1x1) so the bytes are plausible.
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
const AUDIO = Buffer.alloc(5000, 7);

async function post(fields, files = []) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  for (const f of files) fd.append(f.field, new Blob([f.data], { type: f.type }), f.name);
  return fetch(`${BASE}/api/messages`, { method: 'POST', body: fd });
}

try {
  await waitForHealth();
  ok('server starts and /api/health answers');

  const page = await fetch(`${BASE}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /50 Years of Kishore Kumar/);
  ok('serves the page');

  // Validation
  assert.equal((await post({ name: '', message: 'hi' })).status, 400);
  assert.equal((await post({ name: 'X' })).status, 400);
  assert.equal((await post({ name: 'Bot', message: 'spam', website: 'x' })).status, 400);
  assert.equal((await post({ name: 'X' }, [{ field: 'voice', data: AUDIO, type: 'text/html', name: 'v.html' }])).status, 400);
  ok('rejects empty, nameless, spam and wrong file types');

  // Text-only Telugu message
  let r = await post({ name: 'లక్ష్మి', relation: 'చెల్లెలు', message: 'పుట్టినరోజు శుభాకాంక్షలు అన్నయ్యా! 🪷' });
  assert.equal(r.status, 201);
  const first = await r.json();
  assert.equal(first.name, 'లక్ష్మి');
  ok('saves a Telugu text message');

  // Photos + voice
  r = await post(
    { name: 'Ravi', relation: 'Uncle', message: 'Happy 50th!', photoMeta: JSON.stringify([{ w: 640, h: 480 }, { w: 480, h: 640 }]) },
    [
      { field: 'photo', data: JPEG, type: 'image/jpeg', name: 'p1.jpg' },
      { field: 'thumb', data: JPEG, type: 'image/jpeg', name: 't1.jpg' },
      { field: 'photo', data: JPEG, type: 'image/jpeg', name: 'p2.jpg' },
      { field: 'thumb', data: JPEG, type: 'image/jpeg', name: 't2.jpg' },
      { field: 'voice', data: AUDIO, type: 'audio/webm;codecs=opus', name: 'voice.webm' },
    ],
  );
  assert.equal(r.status, 201, await r.clone().text());
  const second = await r.json();
  assert.equal(second.photos.length, 2);
  assert.equal(second.photos[0].w, 640);
  assert.ok(second.photos[0].thumb && second.photos[0].full);
  assert.ok(second.voice_path);
  ok('saves photos (with thumbnails) and a voice note');

  // Voice only (no text, no photos) and photos only (no text, no voice) are both fine
  r = await post({ name: 'Honey', relation: '' }, [{ field: 'voice', data: AUDIO, type: 'audio/mp4', name: 'voice.m4a' }]);
  assert.equal(r.status, 201, await r.clone().text());
  const voiceOnly = await r.json();
  assert.equal(voiceOnly.message, null);
  assert.equal(voiceOnly.relation, null);
  assert.equal(voiceOnly.photos.length, 0);
  assert.ok(voiceOnly.voice_path);
  r = await post({ name: 'Photo Aunty', photoMeta: JSON.stringify([{ w: 640, h: 480 }]) }, [
    { field: 'photo', data: JPEG, type: 'image/jpeg', name: 'p.jpg' },
    { field: 'thumb', data: JPEG, type: 'image/jpeg', name: 't.jpg' },
  ]);
  assert.equal(r.status, 201, await r.clone().text());
  const photoOnly = await r.json();
  assert.equal(photoOnly.message, null);
  assert.equal(photoOnly.voice_path, null);
  assert.equal(photoOnly.photos.length, 1);
  ok('accepts voice-only and photo-only messages');
  for (const m of [voiceOnly, photoOnly]) {
    assert.equal((await fetch(`${BASE}/admin/api/messages/${m.id}`, { method: 'DELETE', headers: auth })).status, 200);
  }

  // Listing, newest first
  const list = await (await fetch(`${BASE}/api/messages?offset=0&limit=12`)).json();
  assert.equal(list.total, 2);
  assert.deepEqual(list.rows.map((m) => m.name), ['Ravi', 'లక్ష్మి']);
  const page2 = await (await fetch(`${BASE}/api/messages?offset=1&limit=1`)).json();
  assert.equal(page2.rows[0].name, 'లక్ష్మి');
  ok('lists messages newest first, with paging');

  const one = await (await fetch(`${BASE}/api/messages/${second.id}`)).json();
  assert.equal(one.message, 'Happy 50th!');
  assert.equal((await fetch(`${BASE}/api/messages/not-a-uuid`)).status, 404);
  ok('fetches a single message');

  const photos = await (await fetch(`${BASE}/api/photos?offset=0&limit=1`)).json();
  assert.equal(photos.items.length, 1);
  assert.equal(photos.items[0].message_id, second.id);
  assert.equal(photos.items[0].index, 0);
  assert.equal(photos.nextCursor, 1);
  const photos2 = await (await fetch(`${BASE}/api/photos?offset=1&limit=5`)).json();
  assert.equal(photos2.items[0].index, 1);
  assert.equal(photos2.nextCursor, null);
  ok('photo gallery pages through every photo');

  // Media
  const img = await fetch(`${BASE}${second.photos[0].full}`);
  assert.equal(img.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await img.arrayBuffer()), JPEG);
  const part = await fetch(`${BASE}${second.voice_path}`, { headers: { Range: 'bytes=0-99' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), `bytes 0-99/${AUDIO.length}`);
  assert.equal((await part.arrayBuffer()).byteLength, 100);
  assert.equal((await fetch(`${BASE}${second.voice_path}`)).headers.get('content-type'), 'audio/webm');
  ok('serves photos and voice (with Range for iPhones)');

  // Admin
  assert.equal((await fetch(`${BASE}/admin`)).status, 401);
  assert.equal((await fetch(`${BASE}/admin/api/messages`, { headers: { Authorization: 'Basic ' + Buffer.from('a:wrong').toString('base64') } })).status, 401);
  assert.equal((await fetch(`${BASE}/admin/export.zip`)).status, 401);
  assert.equal((await fetch(`${BASE}/admin`, { headers: auth })).status, 200);
  const adminList = await (await fetch(`${BASE}/admin/api/messages`, { headers: auth })).json();
  assert.equal(adminList.messages.length, 2);
  ok('admin needs the password');

  const zipRes = await fetch(`${BASE}/admin/export.zip`, { headers: auth });
  assert.equal(zipRes.status, 200);
  const zip = Buffer.from(await zipRes.arrayBuffer());
  assert.equal(zip.subarray(0, 2).toString(), 'PK');
  const names = zip.toString('utf8');
  for (const expected of ['messages.csv', 'messages.html', 'photos/01_లక్ష్మి', 'photos/02_Ravi_Uncle_1.jpg', 'photos/02_Ravi_Uncle_2.jpg', 'voice/02_Ravi_Uncle.webm']) {
    if (expected.startsWith('photos/01')) continue; // first message has no photos
    assert.ok(names.includes(expected), `zip should contain ${expected}`);
  }
  assert.ok(names.includes('పుట్టినరోజు శుభాకాంక్షలు'), 'csv/html keep Telugu text');
  const dir = mkdtempSync(path.join(tmpdir(), 'k50-'));
  writeFileSync(path.join(dir, 'export.zip'), zip);
  ok(`export ZIP has photos/, voice/, messages.csv, messages.html (${zip.length} bytes → ${path.join(dir, 'export.zip')})`);

  assert.equal((await fetch(`${BASE}/admin/api/messages/${first.id}`, { method: 'DELETE', headers: auth })).status, 200);
  const after = await (await fetch(`${BASE}/api/messages`)).json();
  assert.equal(after.total, 1);
  ok('admin can delete a message');

  console.log('\nAll checks passed.');
} catch (err) {
  console.error('\nFAILED:', err.message, '\n--- server log ---\n', log);
  process.exitCode = 1;
} finally {
  server.kill();
}
