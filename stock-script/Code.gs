/**
 * FUTBOLI live stock: Google Apps Script web app.
 * The site reads stock from here, and staff with the passkey change it.
 * Setup steps are in SETUP.md. Do not paste your passkey anywhere public.
 */
const START_PASSKEY = 'PUT-YOUR-PASSKEY-HERE'; // only used the first time; change it from the site afterwards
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
  if (!k) { k = START_PASSKEY; p.setProperty('PASSKEY', k); }
  return k;
}

function doGet() {
  return out_({ ok: true, rows: rows_() });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'bad_request' }); }
  if (!b || String(b.key || '') !== passkey_()) { Utilities.sleep(800); return out_({ ok: false, error: 'bad_key' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const now = new Date();
    if (b.action === 'check') { /* passkey is right */ }
    else if (b.action === 'add') {
      const n = String(b.n || '').slice(0, 120), size = String(b.size || '').slice(0, 10), q = Math.max(1, Math.min(999, Math.floor(Number(b.qty) || 0)));
      if (!n || !size) return out_({ ok: false, error: 'missing' });
      const ex = rows_().find((r) => r.n === n && r.size === size);
      if (ex) { const i = rowIndex_(ex.id); sh.getRange(i, 5, 1, 2).setValues([[ex.qty + q, now]]); }
      else sh.appendRow([Utilities.getUuid().slice(0, 8), n, String(b.c || '').slice(0, 40), size, q, now]);
    }
    else if (b.action === 'change') {
      const i = rowIndex_(b.id); if (i < 0) return out_({ ok: false, error: 'not_found' });
      const cur = Math.floor(Number(sh.getRange(i, 5).getValue()) || 0);
      const d = Number(b.delta) > 0 ? 1 : -1;
      sh.getRange(i, 5, 1, 2).setValues([[Math.max(0, cur + d), now]]);
    }
    else if (b.action === 'remove') {
      const i = rowIndex_(b.id); if (i > 0) sh.deleteRow(i);
    }
    else if (b.action === 'setkey') {
      const nk = String(b.newKey || '').trim();
      if (nk.length < 6) return out_({ ok: false, error: 'short' });
      PropertiesService.getScriptProperties().setProperty('PASSKEY', nk);
    }
    else return out_({ ok: false, error: 'bad_action' });
    return out_({ ok: true, rows: rows_() });
  } finally { lock.releaseLock(); }
}
