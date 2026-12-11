// Runs Code.gs against an in-memory sheet.  node apps-script/check.js        → self-check
//                                           node apps-script/check.js 8743   → also serve it, to test the page locally
const fs = require('fs'), path = require('path'), assert = require('assert');

function load(grid) {
  const shown = v => v instanceof Date ? v.toISOString() : String(v).replace(/^'/, '');
  const range = (r, c, nr, nc) => ({
    getDisplayValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => shown((grid[r - 1 + i] || [])[c - 1 + j] ?? ''))),
    getDisplayValue() { return this.getDisplayValues()[0][0]; },
    setValues(v) { v.forEach((row, i) => { grid[r - 1 + i] = grid[r - 1 + i] || []; row.forEach((x, j) => { grid[r - 1 + i][c - 1 + j] = x; }); }); return this; },
    setNumberFormat() { return this; }, setFontWeight() { return this; },
  });
  const sheet = {
    getLastRow: () => grid.length, setFrozenRows() {},
    getRange: (r, c, nr = 1, nc = 1) => typeof r === 'string' ? range(1, 1, 0, 0) : range(r, c, nr, nc),
    insertColumnAfter: c => grid.forEach(row => row.splice(c, 0, '')),
    deleteRow: r => grid.splice(r - 1, 1),
  };
  const src = fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8');
  const api = new Function('SpreadsheetApp', 'LockService', 'ContentService', src + '\nreturn { doGet, doPost };')(
    { getActive: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }) },
    { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    { createTextOutput: text => ({ text, setMimeType() { return this; } }), MimeType: {} });
  return { get: () => JSON.parse(api.doGet().text), post: d => JSON.parse(api.doPost({ postData: { contents: JSON.stringify(d) } }).text) };
}

const N = 'https://news.northeastern.edu/2026/', T = 'https://www.tiktok.com/@x/video/';
// A sheet as the first version of the script left it.
const first = () => [
  ['TikTok ID', 'TikTok', 'TikTok date', 'Audit status', 'Matched story', 'Mark', 'Note', 'Updated'],
  ['1000001', T + 1, '2026-01-01', 'Needs embed', N + 'a', 'Correct', '', 'then'],
  ['1000002', T + 2, '2026-01-02', 'Needs embed', N + 'b', 'Wrong', "'=note", 'then'],
  ['1000003', T + 3, '2026-01-03', 'No story found', '', 'Correct', '', 'then'],
  ['1000004', T + 4, '2026-01-04', 'Related only', '', 'Correct', '', 'then'],
  ['1000005', T + 5, '2026-01-05', 'Related only', '', 'Not sure', '', 'then'],
];

function check() {
  const grid = first(), s = load(grid), by = () => Object.fromEntries(s.get().rows.map(r => [r.id, r]));
  let r = by();                                                      // the first read upgrades the sheet
  assert.deepStrictEqual(grid[0].slice(5, 8), ['Decision', 'Embed in', 'Note']);
  assert.deepStrictEqual(grid[1].slice(5, 9), ['Embed', N + 'a', '', 'then']);
  assert.deepStrictEqual(r['1000001'], { id: '1000001', v: 'ok', embed: [N + 'a'], note: '', f: 2 });
  assert.deepStrictEqual([r['1000002'].v, r['1000002'].note, grid[2][5]], ['wrong', '=note', 'Don’t embed: wrong story']);
  assert.strictEqual(grid[3][5], 'No story');
  assert.deepStrictEqual([r['1000004'].f, grid[4][5], r['1000005'].f, r['1000005'].v], [1, 'Correct', 2, 'unsure']);
  s.get(); assert.strictEqual(grid[0].length, 9);                    // and only once

  const rel = { id: '1000006', url: T + 6, date: '2026-01-06', status: 'Related only', story: '', note: '' };
  assert(s.post({ ...rel, v: 'ok', f: 2, embed: [N + 'c', N + 'd', 'https://evil.example/x', '=HYPERLINK("x")'] }).ok);
  assert.deepStrictEqual([grid[6][5], grid[6][6]], ['Embed', N + 'c\n' + N + 'd']);   // both stories; anything else dropped
  assert.deepStrictEqual(by()['1000006'].embed, [N + 'c', N + 'd']);
  assert(s.post({ ...rel, v: 'wrong', f: 2, embed: [N + 'c'] }).ok);
  assert.deepStrictEqual([grid[6][5], grid[6][6]], ['Don’t embed', '']);
  assert(s.post({ ...rel, v: 'ok' }).ok);                            // a page still open from before the change
  assert.deepStrictEqual([grid[6][5], by()['1000006'].f], ['Correct', 1]);
  assert(s.post({ id: '1000007', url: T + 7, date: '2026-01-07', status: 'Needs embed', story: N + 'e', v: 'ok', note: '' }).ok);
  assert.deepStrictEqual(by()['1000007'].embed, [N + 'e']);
  assert(s.post({ ...rel, v: '' }).ok); assert(!by()['1000006']);   // clearing removes the row
  assert(!s.post({ ...rel, id: 'x', v: 'ok' }).ok); assert(!s.post({ ...rel, v: 'maybe' }).ok);

  const fresh = [], f = load(fresh);
  assert.deepStrictEqual(f.get(), { rows: [] }); assert.strictEqual(fresh[0].length, 9);
  console.log('Code.gs: all checks pass');
}
check();

if (process.argv[2]) {
  const grid = first(), s = load(grid); let fail = false;
  require('http').createServer((req, res) => {
    const send = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); };
    if (req.url.startsWith('/fail')) { fail = req.url.endsWith('on'); return send({ fail }); }
    if (req.url === '/grid') return send(grid);
    if (fail) return send({}, 500);
    if (req.method !== 'POST') return send(s.get());
    let body = ''; req.on('data', c => { body += c; }).on('end', () => send(s.post(JSON.parse(body))));
  }).listen(+process.argv[2], '127.0.0.1');
}
