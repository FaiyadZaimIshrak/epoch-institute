# The site's messages: how they reach the Institute

Every form on the website sends its message to one of the Institute's own mailboxes. A small program on the
Institute's hosting (`send.php`, on the same server as the site and its mail) receives each form and emails it on.
No outside service is involved.

## Which mailbox gets what

| Mailbox | What arrives |
|---|---|
| research@the-epoch-institute.org | Article submissions (with the Word, OpenDocument, RTF, PDF or text file attached, or the text pasted in), corrections, topic ideas, "write for us" ideas, questions about the data and pictures, applications to contribute |
| outreach@the-epoch-institute.org | Press and partnerships |
| info@the-epoch-institute.org | Opinions for the Community page, newsletter sign-ups, other messages |

Every message comes from **Epoch Institute website**. Its subject says what it is, for example:
- "Correction: /encyclopedia/battle-of-hastings"
- "Article submission: The Mughal Mints"
- "Opinion for the Community page: Reader's name"
- "Newsletter sign-up: reader@example.org"

The text lists every field, then where on the site it was sent from and when.

## Answering

**Press Reply.** The answer goes to the reader, because their address is the message's reply address. Opinions and
newsletter sign-ups carry no reply address: the opinion form asks for no email.

To read the mailboxes:
- in the browser: cPanel, then **Email Accounts**, then **Check Email**;
- in a mail app: cPanel's **Email Accounts**, then **Connect Devices**, shows the settings.

## Putting what arrives on the site

- **An article you accept:** send it to Claude ("publish the article in this email") with the file or text. It goes
  into `data/community/articles.json`, the build makes its page, and its card appears on /community. By hand, add
  `{"title": "…", "author": "…", "ts": <the date in milliseconds>, "content": ["paragraph", "paragraph", …]}` to that file
  and run the build.
- **An opinion you accept:** add it to the `OPINIONS` list near the end of the `community` page, as
  `{ name: "…", text: "…", ts: <milliseconds> }`, or ask Claude.
- **A correction:** check it, then fix the page, or send the message to Claude.
- **A new contributor:** reply to them. Once they join, add their card to the list on the `contributors` page.
- **A newsletter sign-up:** nothing to do. The address is already on the list (below).

## The private folder: a copy of everything for 30 days

On the hosting, outside the website and not reachable from the web, is the folder `epoch-mail`. In cPanel's **File
Manager** it is in your home folder, beside `public_html`. It holds:

- **`inbox/<year-month>/`:** a copy of every message, and of its file, deleted after 30 days. If a mailbox ever fails,
  the message is still here.
- **`subscribers.csv`:** every newsletter sign-up (date, email, where on the site), one line each. It opens in Excel.
  To remove someone who asks to unsubscribe, delete their line.
- **`feedback/<year-month>.tsv`:** the answers to "Was this page useful?" at the foot of entries, profiles and state
  pages: the time, the page, and yes or no, one line each. They are never emailed and hold nothing about the reader.
  It opens in Excel: sort by page to see which pages readers mark "no" most; those are the ones to improve first.
- **`log/<year-month>.log`:** one line per message: the time, the form, the mailbox, its size, and "sent" or
  "NOT SENT, kept". It holds no names or contents.
- **`prize/`:** the Language Research Prize's two lists (see below); deleted by the server after 31 May 2027.
- **`rate/` and `salt`:** the bookkeeping for the spam limits. Leave them alone.

## The Language Research Prize 2027

The prize's page, /language-research-prize, has two forms. Both arrive in **research@the-epoch-institute.org**.

| Form | Open (UTC) | Subject | Attached |
|---|---|---|---|
| Registration | 5 to 20 January 2027 | "Language Research Prize: registration: LRP27-ABC123 (Open)" | the proof of age, as `LRP27-ABC123-proof-of-age.jpg` (or .png, .pdf) |
| Paper | 21 January to 10 February 2027 | "Language Research Prize: paper: LRP27-ABC123 (Young Scholars)" | the paper, as `LRP27-ABC123.docx` or `.pdf` |

- **The reference** (LRP27 and six letters or digits) is made at registration and ties a paper to its registration.
  The paper's mail carries the same one. The subject never holds the entrant's name.
- **The windows are kept by the server.** Outside them a form is refused with the date; the page shows no form then.
  Nothing has to be switched on or off by hand. The days are in three places that must agree (send.php `PRIZE`,
  scripts/tools/make-prize.js `DAYS`, the home page's inline script); scripts/tests/prize-mail.js checks that.
- **One entry per person.** A second registration from the same email address is refused and told to write to
  research@. To change an entry (a new title, another track), answer the entrant by email; nothing on the server
  needs changing. To let someone register again, delete their line from `prize/registrations.tsv` (below).
- **A paper comes only from a registered address.** A second paper from the same address replaces the first: its mail
  says "This replaces the paper sent under the same reference on …". A paper whose category or track differs from the
  registration is accepted, and the mail says so in a line starting "Note:".
- **The entrant gets one automatic email** after registering and one after sending a paper (from research@, fixed
  words: the reference, category, track and the dates). No more than two a day go to one address. **Nothing is sent
  to the parent or guardian**; their name and email are in the registration's mail for you to write to if you wish.

### Before the judges read a paper

Judging is blind. The form tells entrants to leave their name out of the file, and the attachment is renamed to the
reference, but the file's inside is not checked. Before a paper goes to a judge:
1. open it and look for a name on the title page, in headers and footers;
2. in Word: File, Info, Check for Issues, Inspect Document, and remove the document properties and personal
   information (a PDF: File, Properties);
3. send the judges the file under its reference only, never the registration's mail.

### What is kept, and what to delete by hand

The page and /privacy promise two dates. The server keeps its part; the mailbox is yours to clear.

| What | Where | Goes |
|---|---|---|
| Proof-of-age files | only in the registration mails in research@ (the website keeps no copy) | **delete by 28 February 2027**: remove the attachment, or the mail once its details are noted |
| The text of each form, and each paper | `epoch-mail/inbox/<year-month>/` | by itself after 30 days |
| `prize/registrations.tsv` (reference, email, category, track, time) and `prize/papers.tsv` (reference, time) | `epoch-mail/prize/` | by itself after 31 May 2027 |
| Registration and paper mails; any copy you made (a spreadsheet, files sent to judges) | research@ and your own computer | **delete by 31 May 2027**, except the winning and highly commended papers that are published |

A mail app that downloads the mailbox (Outlook, Thunderbird, a phone) keeps its own copy of the ID files: delete them
there too, and empty the Trash.

### Limits, and room in the mailbox

- The prize's forms are counted apart from the other forms: 2,000 prize messages a day in all; one sender (a school
  shares one address) 20 in 10 minutes and 60 a day. A form sent back for a mistake uses none up. The numbers are
  `PRIZE_LIMITS` and `PRIZE_DAY_TOTAL` at the top of send.php.
- An ID photo is made smaller in the entrant's browser (about 0.3 MB; 5 MB at most), a paper may be 10 MB. With
  1,500 entries that is typically 1 to 3 GB of mail. **Check the room in research@ before 5 January** (cPanel, Email
  Accounts: the quota beside the mailbox), and during the last days of each window.
- Each entry sends two emails (one to research@, one to the entrant). Shared hosting caps outgoing mail by the hour:
  **ask the host what the limit is** (cPanel shows it under Email, or support will say). If it is under about 400 an
  hour, deadline day may hold some confirmations back; the entries themselves are still in the private folder.
- If a registration cannot be mailed, the entrant is told it was not sent and can send it again: no registration is
  recorded without its mail.

## Spam and limits

- Only the Institute's own pages can send. A hidden field catches most robots.
- One sender can send at most 5 messages in 10 minutes and 30 a day. Everyone together can send 300 a day. A reader
  who reaches a limit is told to write to the mailbox directly.
- An opinion may hold at most five links.
- Files are for articles only: Word (.docx, .doc), OpenDocument (.odt), RTF, PDF or plain text, up to 10 MB. Each is
  checked to be what its name says.

## Changing where things go

The `ROUTES` list at the top of `send.php` names the mailbox for each form and topic: `research`, `outreach` or
`info`. The /contact page's script names the same mailboxes (its `box` values), so a reader whose message fails is
told the right address. Keep the two in step, or ask Claude to change both and deploy.

## If messages stop arriving

1. Open https://the-epoch-institute.org/send.php. It should show `"ok":true` and `"mail":true`.
2. Look at the newest file in `epoch-mail/log/`.
   - "sent" means the server handed the message to the mail system.
   - "NOT SENT, kept" means the mail system refused it. The copy is in `inbox/`.
3. Check the mailbox's quota in cPanel's **Email Accounts** (a full mailbox refuses mail), and its spam folder.
4. Or ask Claude to check.

## The services the site no longer uses

- **Formspree.** Until 29 October 2026 the forms and the newsletter went there.
  1. Copy the old newsletter sign-ups from the form's **Submissions** tab on formspree.io. The free plan has no Export
     button; each sign-up also reached you by email when it came in.
  2. Add them as lines to `subscribers.csv` (File Manager, **Edit**), in the form `date,email,source`.
  3. Delete the Formspree form once you have them.
- **Google Apps Script and Drive.** See docs/APPS-SCRIPT.md.
