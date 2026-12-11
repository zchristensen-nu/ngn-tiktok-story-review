/** @OnlyCurrentDoc */
// The line above limits this script to the spreadsheet it is attached to.

// NGN TikTok story review: stores each pair's mark in this spreadsheet.
// Deploy as a web app (Execute as: Me, Who has access: Anyone). See SETUP.md.

const SHEET = 'Reviews';
const HEAD = ['TikTok ID', 'TikTok', 'TikTok date', 'Audit status', 'Matched story', 'Decision', 'Embed in', 'Note', 'Updated'];
const NEWS = 'news.northeastern.edu';
const MAX_ROWS = 1000; // the audit has 293 TikToks; this only stops a stranger filling the sheet

// The page sends ok / wrong / unsure. What that means depends on the audit status, so the sheet spells it out.
const WORDS = {
  'Needs embed': { ok: 'Embed', wrong: 'Don’t embed: wrong story' },
  'Related only': { ok: 'Embed', wrong: 'Don’t embed' },
  'Already embedded': { ok: 'Correct', wrong: 'Wrong story' },
  'No story found': { ok: 'No story', wrong: 'A story exists' },
};
// The first version of the page had no embed choices and wrote these. On a "Related only" pair they meant
// "agree, related only" / "a direct story exists", which says nothing about embedding, so they are kept as they are.
const OLD = { ok: 'Correct', wrong: 'Wrong' };
const BACK = { 'Not sure': 'unsure' };
[OLD].concat(Object.keys(WORDS).map(k => WORDS[k])).forEach(w => { BACK[w.ok] = 'ok'; BACK[w.wrong] = 'wrong'; });

function word_(status, v, old) {
  if (v === 'unsure') return 'Not sure';
  const w = WORDS[status];
  return w && !(old && status === 'Related only') ? w[v] : OLD[v];
}

// The page POSTs one pair's mark; we upsert that TikTok's row. The latest mark wins.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (typeof d.id !== 'string' || !/^\d{6,24}$/.test(d.id)) return out_({ ok: false, error: 'bad id' });
    if (['', 'ok', 'wrong', 'unsure'].indexOf(d.v) === -1) return out_({ ok: false, error: 'bad mark' });
    const sh = sheet_();
    const last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getDisplayValues().map(r => r[0]) : [];
    const at = ids.indexOf(d.id);
    if (at === -1 && last > MAX_ROWS) return out_({ ok: false, error: 'sheet full' });
    if (!d.v && !d.note) { if (at !== -1) sh.deleteRow(at + 2); return out_({ ok: true }); } // mark cleared
    const row = at === -1 ? last + 1 : at + 2;
    const old = d.f !== 2; // sent by a page that was opened before the embed choices existed
    const status = cell_(d.status, 40), story = link_(d.story, NEWS);
    let embed = d.v === 'ok' && Array.isArray(d.embed) ? d.embed.slice(0, 5).map(u => link_(u, NEWS)).filter(String) : [];
    if (old && d.v === 'ok' && status === 'Needs embed' && story) embed = [story]; // its "correct" meant: embed in the matched story
    sh.getRange(row, 1, 1, HEAD.length).setValues([[d.id, link_(d.url, 'www.tiktok.com'), cell_(d.date, 10), status,
      story, d.v ? word_(status, d.v, old) : '', embed.join('\n'), cell_(d.note, 500), new Date()]]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// The page GETs every mark so the reviewer's work is there on any device.
// f is 1 for a first-version mark on a "Related only" pair (see OLD); the page shows those as not yet decided.
function doGet() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let sh;
  try { sh = sheet_(); } finally { lock.releaseLock(); }
  if (sh.getLastRow() < 2) return out_({ rows: [] });
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getDisplayValues()
    .filter(r => r[0] && (r[5] || r[7]))
    .map(r => ({ id: r[0], v: BACK[r[5]] || '', embed: r[6] ? r[6].split('\n') : [], note: r[7],
      f: r[3] === 'Related only' && (r[5] === OLD.ok || r[5] === OLD.wrong) ? 1 : 2 }));
  return out_({ rows });
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange('A:A').setNumberFormat('@'); // TikTok IDs are 19 digits: as numbers they would be rounded
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else if (sh.getRange(1, 7).getDisplayValue() !== HEAD[6]) {
    // A sheet from the first version: add the "Embed in" column and spell out the marks already there. Runs once.
    sh.insertColumnAfter(6);
    sh.getRange(1, 6, 1, 2).setValues([[HEAD[5], HEAD[6]]]);
    const n = sh.getLastRow() - 1;
    if (n > 0) sh.getRange(2, 6, n, 2).setValues(sh.getRange(2, 4, n, 3).getDisplayValues().map(r => {
      const v = BACK[r[2]] || '';
      return [v ? word_(r[0], v, true) : '', v === 'ok' && r[0] === 'Needs embed' ? link_(r[1], NEWS) : ''];
    }));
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
