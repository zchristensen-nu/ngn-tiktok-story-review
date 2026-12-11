> This is already done for the live page (11 December 2026). Keep these steps for rebuilding it.

# Connect the results sheet

The page saves marks to a Google Sheet through a small Apps Script web app. Do this once.

1. Open [sheets.new](https://sheets.new). The **Who has access** list in step 6 must offer plain **Anyone**; if your account only offers "Anyone within (your organization)", use a personal Google account instead, because that setting makes reviewers sign in to Google and blocks saving from the page.
2. Name the sheet something like *NGN TikTok story review*.
3. In the sheet, choose **Extensions → Apps Script**.
4. Delete what's in `Code.gs`, paste in everything from [`apps-script/Code.gs`](apps-script/Code.gs), and save.
5. Choose **Deploy → New deployment**. Click the gear next to *Select type* and pick **Web app**.
6. Set **Execute as: Me** and **Who has access: Anyone**, then click **Deploy**.
7. Google asks you to authorize. Choose your account, then **Advanced → Go to (project name)**, then **Allow**. The first line of the script, `@OnlyCurrentDoc`, limits it to this one spreadsheet, and the consent screen should say so.
8. Copy the **Web app URL**. It ends in `/exec`. Send it to Claude, which puts it into the page (`SCRIPT_URL` near the top of the script in `index.html`).

Until that URL is in the page, marks stay in each reviewer's own browser. They are sent to the sheet the next time that reviewer opens the page after it is connected.

## What lands in the sheet

A **Reviews** tab with one row per TikTok that someone has marked: the TikTok link and date, the audit status, the matched story link, the decision, the stories to embed it in (one link per line), the note and when it was saved. A pair marked twice keeps the latest decision, and clearing it removes its row. Rows appear as the review goes, so you can watch it fill in.

The **Decision** wording depends on the audit status:

| Audit status | Yes | No |
| --- | --- | --- |
| Needs embed | Embed | Don’t embed: wrong story |
| Related only | Embed | Don’t embed |
| Already embedded | Correct | Wrong story |
| No story found | No story | A story exists |

Any of them can also be **Not sure**. **Embed in** is the list to work from for the backfill.

Leave the **TikTok ID** column and the wording in the **Decision** column alone: the page uses them to show what has already been checked.

## If you change the script later

Use **Deploy → Manage deployments → Edit → Version: New version**. That keeps the same URL. A *new deployment* creates a new URL, which the page won't know about.
