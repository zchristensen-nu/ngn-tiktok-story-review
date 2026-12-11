# Connect the results sheet

The page saves marks to a Google Sheet through a small Apps Script web app. Do this once.

1. Open [sheets.new](https://sheets.new) **signed in to your personal Google account**. A Northeastern account may only allow "Anyone within Northeastern", which makes reviewers sign in to Google and blocks saving from the page.
2. Name the sheet something like *NGN TikTok story review*.
3. In the sheet, choose **Extensions → Apps Script**.
4. Delete what's in `Code.gs`, paste in everything from [`apps-script/Code.gs`](apps-script/Code.gs), and save.
5. Choose **Deploy → New deployment**. Click the gear next to *Select type* and pick **Web app**.
6. Set **Execute as: Me** and **Who has access: Anyone**, then click **Deploy**.
7. Google asks you to authorize. Choose your account, then **Advanced → Go to (project name)**, then **Allow**. The script only reads and writes this one spreadsheet.
8. Copy the **Web app URL**. It ends in `/exec`. Send it to Claude, which puts it into the page (`SCRIPT_URL` near the top of the script in `index.html`).

Until that URL is in the page, marks stay in each reviewer's own browser. They are sent to the sheet the next time that reviewer opens the page after it is connected.

## What lands in the sheet

A **Reviews** tab with one row per TikTok that someone has marked: the TikTok link and date, the audit status, the matched story link, the mark (Correct, Wrong or Not sure), the note, who marked it and when. A pair marked twice keeps the latest mark. Rows appear as people review, so you can watch it fill in.

Leave the **TikTok ID** column and the wording in the **Mark** column alone: the page uses them to show each reviewer what has already been checked. You can change a mark by hand as long as it is one of the three words.

## If you change the script later

Use **Deploy → Manage deployments → Edit → Version: New version**. That keeps the same URL. A *new deployment* creates a new URL, which the page won't know about.
