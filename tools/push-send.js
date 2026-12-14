#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════════════
   MOTHERBASE · THE STATUS CHECK, PUSHED TO A PHONE

   Tom, 2026-12-14: "I want push notifs, I want status to ask me what I'm up
   to just like the PC version". STATUS.exe asks on a timer; a phone page
   cannot run a timer while it is closed, so this asks for it. GitHub
   Actions runs it every ten minutes (.github/workflows/status-push.yml).

   What it reads, all with the service account in the FIREBASE_SA secret:
     u/<uid>/push/<k>   one phone that switched it on in STATUS, Settings,
                        TRACK: {sub: {endpoint, keys: {p256dh, auth}}, tz, at, sent}
     u/<uid>/vapid      the account's own key pair, made by that phone:
                        {pub (base64url, 65 bytes), jwk (the private half)}
     the account's STATUS settings rows, the same ones STATUS.exe's timer
     reads: desk.min, desk.max (minutes, a different gap each time),
     desk.from, desk.to (hours, 0 and 0 all day), desk.on, check.at (the
     last check answered anywhere), and today's deskon (minutes at the PC).

   When it sends, per account:
     · inside the hours, in the phone's own time zone;
     · not while he is at the PC with its timer on (deskon touched in the
       last 10 minutes): STATUS.exe asks there;
     · a gap after the later of the last check answered and the last push,
       the gap between desk.min and desk.max picked from that moment, so
       one moment always gives the same gap.
   An unanswered push is followed by another one gap later, like the PC
   check that never goes away. The notification carries one tag, so the
   phone shows one at a time.

   No packages: Node's own crypto does the Web Push encryption (RFC 8291),
   the VAPID signature (RFC 8292) and the Google sign-in. It prints counts
   only. The repo is public and so are these logs.

   node tools/push-send.js            the scheduled run
   node tools/push-send.js --test     a push to every phone switched on, now
   ══════════════════════════════════════════════════════════════════════════ */
'use strict';
const crypto = require('crypto');

const DB = process.env.MB_DB || 'https://motherbase-96011-default-rtdb.asia-southeast1.firebasedatabase.app';
const SUBJECT = 'https://tomoncupa.github.io/Motherbase/';
const DEF = { on: 1, min: 60, max: 90, from: 8, to: 21 };
const AT_PC_MIN = 10;

/* ── base64url ── */
const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

/* ── RFC 8291: one message, aes128gcm, one record ──
   `as` and `salt` are for the test only; a real send makes fresh ones. */
function encrypt(sub, text, as, salt) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const ecdh = crypto.createECDH('prime256v1');
  if (as) ecdh.setPrivateKey(as); else ecdh.generateKeys();
  const asPub = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPub);
  salt = salt || crypto.randomBytes(16);
  const prkKey = hmac(auth, shared);
  const ikm = hmac(prkKey, Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub, Buffer.from([1])]));
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01', 'binary')).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01', 'binary')).subarray(0, 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text, 'utf8'), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head, 0);
  head.writeUInt32BE(4096, 16);
  head[20] = asPub.length;
  return Buffer.concat([head, asPub, body]);
}

/* ── RFC 8292: the VAPID header ── */
function vapid(endpoint, keys, now) {
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = b64u(JSON.stringify({ aud, exp: Math.floor((now || Date.now()) / 1000) + 12 * 3600, sub: SUBJECT }));
  const j = keys.jwk;
  const key = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: j.x, y: j.y, d: j.d }, format: 'jwk' });
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + claims), { key, dsaEncoding: 'ieee-p1363' });
  return 'vapid t=' + head + '.' + claims + '.' + b64u(sig) + ', k=' + keys.pub;
}

async function send(sub, keys, msg) {
  const body = encrypt(sub, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '1800',
      Urgency: 'high',
      Topic: 'statuscheck',
      Authorization: vapid(sub.endpoint, keys),
    },
    body,
  });
  return r.status;
}

/* ── Google: the service account's access token ── */
async function token(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64u(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + claims), sa.private_key);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') +
      '&assertion=' + head + '.' + claims + '.' + b64u(sig),
  });
  if (!r.ok) throw new Error('Google sign-in refused: ' + r.status);
  return (await r.json()).access_token;
}

/* ── the database ── */
let TOK = '';
const pathOf = p => p.split('/').map(encodeURIComponent).join('/');
async function db(method, path, body, q) {
  const u = DB + '/' + pathOf(path) + '.json?access_token=' + encodeURIComponent(TOK) + (q || '');
  const r = await fetch(u, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(method + ' refused: ' + r.status);
  return r.json();
}
/* the key a row sits under in u/<uid>/rows, as shared/cloud.js writes it */
const enc = id => String(id).replace(/[.$#\[\]\/~\x00-\x1f\x7f]/g, c => '~' + c.charCodeAt(0).toString(16).padStart(2, '0'));
const clean = s => String(s == null ? '' : s).replace(/\|/g, '-');
const rowKey = (type, date, key) => enc('local|' + clean(type) + '|' + clean(date || '') + '|' + clean(key));
async function payload(uid, type, date, key) {
  const r = await db('GET', 'u/' + uid + '/rows/' + rowKey(type, date, key));
  return r && !r.deleted ? r.payload || null : null;
}
async function setting(uid, k) { const p = await payload(uid, 'setting', null, 'status.' + k); return p ? p.v : null; }

/* ── the clock, in his time zone ── */
function local(ms, tz) {
  const parts = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(ms)).forEach(p => { parts[p.type] = p.value; });
  const h = +parts.hour % 24;
  return { date: parts.year + '-' + parts.month + '-' + parts.day, h, min: h * 60 + +parts.minute };
}
/* the same window STATUS.exe uses: from..to hours, 0 and 0 all day, wraps past midnight */
function inHours(h, from, to) {
  if (from === to) return true;
  return from < to ? (h >= from && h < to) : (h >= from || h < to);
}
/* one moment, one gap: the same answer every run until something changes */
function gapAfter(last, min, max) {
  if (max < min) max = min;
  const n = crypto.createHash('sha256').update(String(last)).digest().readUInt32BE(0);
  return (min + n % (max - min + 1)) * 60000;
}
function due(c) {
  if (!inHours(c.here.h, c.from, c.to)) return 'hours';
  if (c.atPc) return 'at the PC';
  const last = Math.max(c.checkAt || 0, c.sent || 0);
  if (c.now - last < gapAfter(last, c.min, c.max)) return 'waiting';
  return '';
}

async function account(uid, now, test) {
  const phones = await db('GET', 'u/' + uid + '/push');
  if (!phones || typeof phones !== 'object') return { phones: 0 };
  const keys = await db('GET', 'u/' + uid + '/vapid');
  if (!keys || !keys.pub || !keys.jwk) return { phones: 0, why: 'no keys' };
  const list = Object.keys(phones).filter(k => phones[k] && phones[k].sub && phones[k].sub.endpoint);
  if (!list.length) return { phones: 0 };

  const num = (v, d) => (v == null || v === '' || isNaN(+v)) ? d : +v;
  const [on, min, max, from, to, checkAt] = await Promise.all(
    ['desk.on', 'desk.min', 'desk.max', 'desk.from', 'desk.to', 'check.at'].map(k => setting(uid, k)));
  const tz = phones[list[0]].tz || 'UTC';
  const here = local(now, tz);
  let atPc = false;
  if (num(on, DEF.on)) {
    const dk = await payload(uid, 'deskon', here.date, '');
    const spans = dk && Array.isArray(dk.on) ? dk.on : [];
    atPc = spans.some(s => Array.isArray(s) && +s[1] >= here.min - AT_PC_MIN && +s[0] <= here.min + 1);
  }
  const why = test ? '' : due({
    now, here, atPc, checkAt: num(checkAt, 0),
    sent: Math.max(0, ...list.map(k => +phones[k].sent || 0)),
    min: num(min, DEF.min) || DEF.min, max: num(max, DEF.max) || DEF.max,
    from: num(from, DEF.from), to: num(to, DEF.to),
  });
  if (why) return { phones: list.length, why };

  const msg = { title: 'STATUS CHECK', body: 'How are you?', url: 'status/?check=1', tag: 'statuscheck', at: now };
  let sent = 0, gone = 0, failed = 0;
  for (const k of list) {
    let st = 0;
    try { st = await send(phones[k].sub, keys, msg); } catch (e) { st = 0; }
    if (st >= 200 && st < 300) { sent++; await db('PATCH', 'u/' + uid + '/push/' + k, { sent: now }); }
    else if (st === 404 || st === 410) { gone++; await db('DELETE', 'u/' + uid + '/push/' + k); }
    else failed++;
  }
  return { phones: list.length, sent, gone, failed };
}

async function main() {
  const test = process.argv.includes('--test');
  const raw = process.env.FIREBASE_SA;
  if (!raw) { console.log('FIREBASE_SA is not set: nothing to do.'); return; }
  let sa;
  try { sa = JSON.parse(raw); } catch (e) { throw new Error('FIREBASE_SA is not the JSON file Firebase gave'); }
  TOK = process.env.MB_TOKEN || await token(sa);   /* MB_TOKEN: a local test only */
  const users = await db('GET', 'u', null, '&shallow=true');
  const now = Date.now();
  const tally = { accounts: 0, phones: 0, sent: 0, gone: 0, failed: 0, waiting: 0 };
  for (const uid of Object.keys(users || {})) {
    let r;
    try { r = await account(uid, now, test); } catch (e) { tally.failed++; continue; }
    if (!r.phones) continue;
    tally.accounts++; tally.phones += r.phones;
    tally.sent += r.sent || 0; tally.gone += r.gone || 0; tally.failed += r.failed || 0;
    if (r.why) tally.waiting++;
  }
  console.log(Object.keys(tally).map(k => k + ' ' + tally[k]).join(', '));
  if (tally.failed) process.exitCode = 1;
}

if (require.main === module) main().catch(e => { console.log(String(e && e.message || e)); process.exit(1); });
module.exports = { encrypt, vapid, gapAfter, inHours, local, due, rowKey };
