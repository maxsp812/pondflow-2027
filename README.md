# 🪷 PondFlow 2027

A joyful 365-day yoga streak tracker (PWA). Every month a tadpole grows into a yoga frog; 12 frogs on 12 lily pads = grand finale.
No build step – plain HTML/CSS/ES modules. Works fully offline; optional Firebase sync.

## Run locally
```
npx http-server . -p 8080 -c-1
```
(Service workers need `http://localhost` or HTTPS.) Use **Settings → Test date** to preview the pond before 1 Jan 2027.

## Deploy (updates reach your phone without cables)
1. Push this folder to GitHub → Settings → Pages → deploy from branch (or drag the folder onto Netlify / `vercel --prod`).
2. Open the URL on your phone → *Add to Home Screen*.
3. On each new deploy **bump `VERSION` in `sw.js`** (and `APP_VERSION` in `js/app.js`), then on the phone tap **Settings → Check for App Updates / Refresh**. The app also updates itself on next launch.

## Growth rules
Unique days completed in a month: 0–5 tadpole · 6–12 back legs · 13–19 front legs · 20–26 froglet · 27+ yoga frog (stays on that month's pad). Extra sessions on the same date never advance the counter – only a new local date does.

## Firebase sync (free Spark plan)
1. console.firebase.google.com → new project → add a **Web app** → copy config into `firebaseConfig.js`.
2. Authentication → enable **Anonymous** and **Email/Password**. Firestore → create database.
3. Firestore rules:
```
rules_version = '2';
service cloud.firestore { match /databases/{db}/documents {
  match /users/{uid}/{document=**} { allow read, write: if request.auth != null && request.auth.uid == uid; }
}}
```
4. In the app: Settings → create an account on phone #1, sign in with the same on any other device. Authorised domains (Auth → Settings) must include your hosting domain.

Local storage is always the source of truth; sessions merge by id, newest `updatedAt` wins, deletions sync as tombstones.

## YouTube details
- Paste any YouTube URL → title/channel/thumbnail via oEmbed (no key). Duration is guessed from titles like "… | 20 Min"; poses auto-detected from the title.
- Browsers can't read YouTube transcripts directly (CORS). Optional: set `integrations.helperUrl` (tiny proxy returning `{title,author,duration,transcript}`) or `youtubeApiKey` (search + exact durations) in `firebaseConfig.js`. Manual pose tags always work.

## Files
`index.html` · `styles.css` · `sw.js` · `manifest.json` · `firebaseConfig.js` · `js/` (app, pond, frog, store, stats, sync, youtube, confetti) · `icons/` (regenerate PNGs with `make-icons.ps1`).
