/** @OnlyCurrentDoc */
// The line above limits this script to the spreadsheet it is attached to.

// NGN TikTok story review: stores each pair's mark in this spreadsheet.
// Deploy as a web app (Execute as: Me, Who has access: Anyone). See SETUP.md.

const SHEET = 'Reviews';
const HEAD = ['TikTok ID', 'TikTok', 'TikTok date', 'Audit status', 'Matched story', 'Mark', 'Note', 'Updated'];
const MARKS = { ok: 'Correct', wrong: 'Wrong', unsure: 'Not sure', '': '' };
const MAX_ROWS = 1000; // the audit has 293 TikToks; this only stops a stranger filling the sheet

// The page POSTs one pair's mark; we upsert that TikTok's row. The latest mark wins.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (typeof d.id !== 'string' || !/^\d{6,24}$/.test(d.id)) return out_({ ok: false, error: 'bad id' });
    if (!Object.prototype.hasOwnProperty.call(MARKS, d.v)) return out_({ ok: false, error: 'bad mark' });
    const sh = sheet_();
    const last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getDisplayValues().map(r => r[0]) : [];
    const at = ids.indexOf(d.id);
    if (at === -1 && last > MAX_ROWS) return out_({ ok: false, error: 'sheet full' });
    if (!d.v && !d.note) { if (at !== -1) sh.deleteRow(at + 2); return out_({ ok: true }); } // mark cleared
    const row = at === -1 ? last + 1 : at + 2;
    sh.getRange(row, 1, 1, HEAD.length).setValues([[d.id, link_(d.url, 'www.tiktok.com'), cell_(d.date, 10), cell_(d.status, 40),
      link_(d.story, 'news.northeastern.edu'), MARKS[d.v], cell_(d.note, 500), new Date()]]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// The page GETs every mark so the reviewer's work is there on any device.
function doGet() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!sh || sh.getLastRow() < 2) return out_({ rows: [] });
  const back = { Correct: 'ok', Wrong: 'wrong', 'Not sure': 'unsure' };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getDisplayValues()
    .filter(r => r[0] && (r[5] || r[6]))
    .map(r => ({ id: r[0], v: back[r[5]] || '', note: r[6] }));
  return out_({ rows });
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange('A:A').setNumberFormat('@'); // TikTok IDs are 19 digits: as numbers they would be rounded
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// Only links to the two sites the audit covers are stored.
function link_(u, host) {
  const s = String(u == null ? '' : u);
  return s.indexOf('https://' + host + '/') === 0 ? s.slice(0, 300) : '';
}

// Plain text only: a leading = + - @ would otherwise become a formula.
function cell_(v, max) {
  const s = String(v == null ? '' : v).slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
