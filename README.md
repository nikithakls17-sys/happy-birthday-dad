# 50 Years of Kishore Kumar 🪷

A birthday tribute wall for Kishore's 50th birthday. Family and friends open the link (usually from WhatsApp) and can leave a written message in any language, as many photos as they like, and a voice message, with no login.

- Mobile-first, with large text, big buttons and high contrast
- **English / తెలుగు** switch for the whole interface
- **Text size** buttons (A / A+ / A++). The page remembers the choice on each phone.
- Rotating writing prompts instead of an empty message box
- Photos are compressed on the phone before upload (about 1600 px, roughly 300 KB each), and the gallery loads small thumbnails lazily
- Voice recording in the browser, with playback before sending
- Plain HTML/CSS/JS with no build step and no npm. Supabase holds the database and file storage.

```
index.html          page + illustrations
css/styles.css      theme
js/app.js           gallery, form, photos, voice recorder
js/i18n.js          every English + Telugu string (edit wording here)
js/api.js           small Supabase client (REST, no library)
config.js           ← your Supabase URL + key go here
supabase/setup.sql  database, storage bucket and security rules
```

---

## 1. Set up Supabase (free tier, about 5 minutes)

1. Go to <https://supabase.com>, sign in, and click **New project**. Pick any name and password, and the region closest to your family (for India, **Mumbai / ap-south-1**).
2. When the project is ready, open **SQL Editor → New query**. Paste the whole of [`supabase/setup.sql`](supabase/setup.sql) and click **Run**. This creates:
   - the `messages` table
   - a public `tribute` storage bucket for photos and voice notes
   - security rules: anyone can **read** and **add**, and nobody but you can edit or delete
3. Open **Project Settings → API** (or **API Keys**) and copy:
   - **Project URL**, for example `https://abcdefghijkl.supabase.co`
   - the **anon public** key (starts with `eyJ…`) or the **publishable** key (`sb_publishable_…`)
4. Paste both into [`config.js`](config.js):

   ```js
   export default {
     SUPABASE_URL: 'https://abcdefghijkl.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...',
     BUCKET: 'tribute',
   };
   ```

   This key is designed to be public. The security rules from step 2 decide what visitors can do. **Never** put the `service_role` / secret key here.

> Before `config.js` is filled in, the site runs in **preview mode**. It shows two sample messages, and anything you submit disappears when you refresh.

## 2. Try it on your computer

The voice recorder needs `localhost` or `https`, so open the site through a small local server rather than double-clicking the file:

```bash
cd kishore-50
python -m http.server 8000      # or: npx serve .
```

Then open <http://localhost:8000>.

## 3. Deploy

### Option A: Vercel (easiest)
1. Push this folder to a GitHub repository.
2. On <https://vercel.com>, choose **Add New → Project** and import the repository.
3. Set Framework Preset to **Other**, leave the Build Command empty, and leave the Output Directory as `./`. Then click **Deploy**.

You can also skip GitHub and run `npx vercel` inside the folder.

### Option B: GitHub Pages
1. Push this folder to a GitHub repository.
2. Open **Settings → Pages**. Under Source choose **Deploy from a branch**, then select `main` and `/ (root)`.
3. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

(The empty `.nojekyll` file tells GitHub Pages to serve the files as-is.)

### Make the WhatsApp preview look nice
WhatsApp shows the title and description from `index.html`. To add a preview picture:
1. Add an image named `og-image.jpg` (1200×630 works well, for example a photo of Kishore) to the folder.
2. In `index.html`, uncomment the `og:image` line and set it to the **full** URL, for example `https://your-site.vercel.app/og-image.jpg`.

---

## Looking after the wall

- **Remove a message:** in Supabase open **Table Editor → messages**, select the row and delete it. To delete its photos and voice note too, open **Storage → tribute** and delete the folder named after the message `id`.
- **Keep everything as a keepsake:** **Table Editor → messages → Export → CSV** saves the text. The photos and voice files are in **Storage → tribute**.
- **Change any wording or translation:** edit [`js/i18n.js`](js/i18n.js).

### Free tier notes
- Supabase's free plan includes 1 GB of storage and 5 GB of downloads a month. With compressed photos (about 300 KB plus a 60 KB thumbnail) that covers a few thousand photos.
- ⚠️ **Free projects pause after about a week with no activity.** If the link will sit unused for a while before the birthday, open the site (or the Supabase dashboard) every few days, or restore the project from the dashboard if it has paused.

### Troubleshooting
| Problem | Fix |
|---|---|
| "Could not load messages" | Check `SUPABASE_URL` / key in `config.js`, and that `setup.sql` ran without errors. |
| Sending fails | Open the browser console. A `new row violates row-level security` error means `setup.sql` was not run completely, so run it again. |
| Voice button says it isn't supported | The site must be on `https://` (Vercel and GitHub Pages are). In-app browsers can block the microphone, so open the link in Chrome or Safari. |
| Voice notes recorded on Android won't play on an old iPhone | Very old iOS versions (before 17) can't play WebM audio. Updating iOS fixes it. |
