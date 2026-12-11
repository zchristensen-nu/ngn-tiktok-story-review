# NGN TikTok story review

A side-by-side check of every @northeasternglobalnews TikTok against the news.northeastern.edu story it was matched to, ahead of backfilling TikTok embeds. Reviewers mark each pair correct, wrong or not sure. Marks go to a Google Sheet; see [SETUP.md](SETUP.md).

- `index.html` is the whole page.
- `data.json` holds the audit: the 53 TikToks posted in 2026 and the stories they were matched to, as of 10 December 2026. (The full audit covered 293 TikToks back to October 2023; earlier years were cut from this page.)
- `t0.jpg`, `t1.jpg`, `s0.jpg` and `s5.jpg` are sheets of TikTok covers and story photos.
- `apps-script/Code.gs` is the Google Apps Script that stores marks. `node apps-script/check.js` checks it against a stand-in sheet.
