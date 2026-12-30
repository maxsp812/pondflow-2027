// ─────────────────────────────────────────────────────────────
//  PondFlow 2027 – the ONE config file.
//  1. Firebase (optional, free Spark plan): paste your web-app config below.
//     Console → Project settings → Your apps → Web app → SDK config.
//     Also enable Authentication → Anonymous + Email/Password, and create Firestore.
//     Until apiKey is filled in, the app runs 100% locally (offline-first) and
//     everything still works – you just won't get cross-device sync.
// ─────────────────────────────────────────────────────────────
export const cfg = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};

// ─────────────────────────────────────────────────────────────
//  2. Optional YouTube helpers (leave blank to use the free, key-less mode)
//   youtubeApiKey : YouTube Data API v3 key → enables in-app search + exact durations.
//   helperUrl     : your own tiny endpoint (e.g. a Cloudflare Worker) that accepts
//                   GET <helperUrl>?v=VIDEO_ID and returns JSON:
//                   { title, author, duration /*seconds*/, transcript /*string*/ }
//                   Used to pull transcript → auto pose keywords. Browsers can't scrape
//                   YouTube transcripts directly (CORS), so manual pose tags remain available.
// ─────────────────────────────────────────────────────────────
export const integrations = {
  youtubeApiKey: '',
  helperUrl: ''
};
