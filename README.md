# NGN TikTok story review

A side-by-side check of every @northeasternglobalnews TikTok against the news.northeastern.edu story it was matched to, ahead of backfilling TikTok embeds. Reviewers mark each pair correct, wrong or not sure. Marks go to a Google Sheet; see [SETUP.md](SETUP.md).

- `index.html` is the whole page.
- `data.json` holds the audit: 293 TikToks and the stories they were matched to, as of 10 December 2026.
- `t0.jpg`–`t6.jpg` and `s0.jpg`–`s5.jpg` are sheets of TikTok covers and story photos.
- `apps-script/Code.gs` is the Google Apps Script that stores marks.
