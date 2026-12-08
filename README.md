# 50 Years of Kishore Kumar 🪷

A birthday tribute wall for Kishore's 50th birthday. Family and friends open the link (usually from WhatsApp) and can leave a written message in any language, as many photos as they like, and a voice message, with no login.

**The wall** is an old painted scroll, with wooden rollers, aged paper, and a border of lotuses, cows and banana leaves:
1. **Photo gallery:** every photo, in painted frames. Tap a photo to open the message it came with.
2. **Lotus pond:** one lotus per person, on stems of different heights, with their name and relation underneath. Tap a lotus to read the message.

**The message popup** shows the message large and easy to read: name, relation, full text, swipeable photos and the voice note. It has big Close buttons, the phone's Back button also closes it, and "Next message" moves through the pond.

**Also included:**
- English / తెలుగు switch, **text size** buttons (A / A+ / A++) and rotating writing prompts
- Photos are compressed on the phone before upload (about 1600 px plus a 640 px thumbnail)
- A friendly "Waking up, one moment…" screen while the free server starts
- A **password-protected `/admin`** page that downloads everything as a ZIP and lets you delete messages

```
public/            the web page (HTML, CSS, JS), served by the server
  js/i18n.js       every English + Telugu string (edit wording here)
server/index.js    Express server + API
server/db.js       Postgres: messages AND photo/voice files (stored as binary)
server/export.js   the "Download everything" ZIP
server/admin.html  the admin page
render.yaml        Render Blueprint: free web service + free Postgres
test/smoke.mjs     end-to-end API check (npm test)
```

Everything is stored in the database, including photos and voice notes. Nothing is written to the server's disk, because Render's free disk is wiped on every restart.

---

## Deploy on Render (free, about 10 minutes)

1. **Push this folder to GitHub.** It already lives at `github.com/nikithakls17-sys/happy-birthday-dad`.
2. Sign in at <https://dashboard.render.com> (signing in with GitHub is easiest).
3. Click **New → Blueprint** and connect the `happy-birthday-dad` repository. If Render can't see it, click **Configure GitHub** and give Render access to that repo.
4. Render reads `render.yaml` and shows two free resources:
   - `kishore50-db`, a Postgres database
   - `happy-birthday-dad`, the web service
5. It asks for **`ADMIN_PASSWORD`**. Type a password only you know, which you'll use for `/admin`.
6. Click **Apply**. The first build takes a few minutes. When it finishes, your link is shown at the top of the web service page, for example `https://happy-birthday-dad.onrender.com`.

Every `git push` to `main` redeploys automatically.

### Before you share the link
- Open the link once yourself, post a test message, then delete it from `/admin`.
- **WhatsApp preview picture:** `public/og-image.jpg` (square, 900×900, because WhatsApp crops previews to a square) is set up for `https://happy-birthday-dad-fgf3.onrender.com`. If the site address ever changes, update the `og:url` and `og:image` lines in `public/index.html`.

### Free plan things to know
| | |
|---|---|
| **Sleeping** | The free web service sleeps after 15 minutes without visitors, and the next visitor waits up to about a minute. **This repo keeps it awake:** `.github/workflows/keep-awake.yml` visits `/api/health` every 5 minutes until `END_DATE` (15 Dec 2026), then stops by itself. To change the date, edit `END_DATE` in that file. To run it right away, open GitHub → **Actions → Keep the site awake → Run workflow**. One service running all week uses about 170 of the 750 free hours a month. |
| **Database expiry** | Render's free Postgres **expires 30 days after it's created**. That's plenty for a week, but **download the ZIP from `/admin` before then**. |
| **Storage** | 1 GB. Each photo is about 300–400 KB including its thumbnail, so that's roughly 2,000+ photos. `/admin` shows how much is used. |

---

## Admin page: `/admin`

Open `https://YOUR-LINK/admin`. The browser asks for a username and password: type anything for the username and your `ADMIN_PASSWORD` as the password.

- **Download everything (ZIP)** gives you:
  - `photos/`: every photo, named like `01_Ravi_Uncle_1.jpg`. Numbers follow the order messages arrived, oldest first.
  - `voice/`: every voice note, named the same way, for example `01_Ravi_Uncle.webm`
  - `messages.csv`: number, date, name, relation, message, photo and voice file names. It opens in Excel with Telugu intact.
  - `messages.html`: a keepsake page of all messages with their photos. **Unzip first**, open it in Chrome, then use **Print → Save as PDF**.
- **Delete** removes a message along with its photos and voice note, which is useful for test posts.

To change `ADMIN_PASSWORD` later: Render → `happy-birthday-dad` → **Environment**.

---

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer. No database is needed locally, because a built-in one (PGlite) is used automatically.

- **Windows:** double-click **`start-preview.bat`**. It installs everything the first time and opens <http://localhost:8765>. The local admin password is `local`.
- **Any system:**
  ```bash
  npm install
  npm start                 # http://localhost:8765
  npm test                  # runs the end-to-end API check
  ```

Without `DATABASE_URL`, data lives in memory and disappears on restart. To keep it between runs, set `PGLITE_DIR=./.localdb`. `start-preview.bat` already does this.

### Troubleshooting
| Problem | Fix |
|---|---|
| Render build fails on `npm ci` | Make sure `package-lock.json` is committed. |
| "Waking up" never finishes | Check the service's **Logs** on Render, and confirm the `kishore50-db` database shows *Available*. |
| `/admin` says "Admin is turned off" | `ADMIN_PASSWORD` isn't set: add it under the service's **Environment** tab. |
| Voice button says it isn't supported | Open the link in Chrome or Safari. Some in-app browsers block the microphone. |
| Voice notes from Android won't play on an old iPhone | iOS versions before 17 can't play WebM audio. Updating iOS fixes it. |
