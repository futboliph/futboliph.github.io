/**
 * FUTBOLI live stock: Google Apps Script web app.
 * The site reads stock from here, and staff with the passkey change it.
 * Setup steps are in SETUP.md. Do not paste your passkey anywhere public.
 */
const START_PASSKEY = 'PUT-YOUR-PASSKEY-HERE'; // only used the first time; change it from the site afterwards
const PLACEHOLDER = 'PUT-YOUR-' + 'PASSKEY-HERE';
const MIN_KEY = 8; // shortest passkey allowed
const MAX_WRONG = 15; // wrong passkeys before staff changes pause
const PAUSE_MS = 15 * 60 * 1000; // how long wrong tries are counted, and how long the pause lasts
const SHEET_NAME = 'ON HAND';
const HEAD = ['id', 'Jersey', 'Category', 'Size', 'Qty', 'Updated'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { sh = ss.insertSheet(SHEET_NAME); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
function rows_() {
  const v = sheet_().getDataRange().getValues();
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!r[0] || !r[1] || !r[3]) continue;
    out.push({ id: String(r[0]), n: String(r[1]), c: String(r[2]), size: String(r[3]), qty: Math.max(0, Math.floor(Number(r[4]) || 0)) });
  }
  return out;
}
function rowIndex_(id) {
  const ids = sheet_().getRange(1, 1, Math.max(1, sheet_().getLastRow()), 1).getValues();
  for (let i = 1; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 1;
  return -1;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function passkey_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('PASSKEY');
  if (!k) {
    // The sample passkey is public, so it never unlocks anything.
    if (START_PASSKEY === PLACEHOLDER || START_PASSKEY.trim().length < MIN_KEY) return '';
    k = START_PASSKEY.trim(); p.setProperty('PASSKEY', k);
  }
  return k;
}
// Returns '' when the passkey is right, or the reason it was refused. Call it while holding the script lock,
// so many guesses sent at once are still counted one by one.
function refuse_(key) {
  const real = passkey_();
  if (!real) return 'not_set';
  const p = PropertiesService.getScriptProperties(), now = Date.now();
  let w = { n: 0, from: now };
  try { w = JSON.parse(p.getProperty('WRONG')) || w; } catch (x) { /* start a new count */ }
  if (now - w.from > PAUSE_MS) w = { n: 0, from: now };
  if (w.n >= MAX_WRONG) return 'locked';
  if (String(key || '') === real) return '';
  w.n++;
  if (w.n >= MAX_WRONG) w.from = now;
  p.setProperty('WRONG', JSON.stringify(w));
  return 'bad_key';
}
// Text that starts with = + - or @ would run as a formula in the sheet, so those leading characters are dropped.
function text_(v, max) { return String(v || '').replace(/^[\s=+\-@']+/, '').slice(0, max); }

function doGet() {
  return out_({ ok: true, rows: rows_() });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'bad_request' }); }
  if (!b) return out_({ ok: false, error: 'bad_request' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const no = refuse_(b.key);
    if (no) return out_({ ok: false, error: no });
    const sh = sheet_();
    const now = new Date();
    if (b.action === 'check') { /* passkey is right */ }
    else if (b.action === 'add') {
      const n = text_(b.n, 120), size = text_(b.size, 10), q = Math.max(1, Math.min(999, Math.floor(Number(b.qty) || 0)));
      if (!n || !size) return out_({ ok: false, error: 'missing' });
      const ex = rows_().find((r) => r.n === n && r.size === size);
      if (ex) { const i = rowIndex_(ex.id); sh.getRange(i, 5, 1, 2).setValues([[Math.min(999, ex.qty + q), now]]); }
      else sh.appendRow([Utilities.getUuid().slice(0, 8), n, text_(b.c, 40), size, q, now]);
    }
    else if (b.action === 'change') {
      const i = rowIndex_(b.id); if (i < 0) return out_({ ok: false, error: 'not_found' });
      const cur = Math.floor(Number(sh.getRange(i, 5).getValue()) || 0);
      const d = Number(b.delta) > 0 ? 1 : -1;
      sh.getRange(i, 5, 1, 2).setValues([[Math.max(0, Math.min(999, cur + d)), now]]);
    }
    else if (b.action === 'remove') {
      const i = rowIndex_(b.id); if (i > 0) sh.deleteRow(i);
    }
    else if (b.action === 'setkey') {
      const nk = String(b.newKey || '').trim();
      if (nk.length < MIN_KEY || nk === PLACEHOLDER) return out_({ ok: false, error: 'short' });
      PropertiesService.getScriptProperties().setProperty('PASSKEY', nk);
    }
    else return out_({ ok: false, error: 'bad_action' });
    return out_({ ok: true, rows: rows_() });
  } finally { lock.releaseLock(); }
}
