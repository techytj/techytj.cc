// The whole game is saved on the first visit, so it starts with no connection.
// Newest version first when the server answers; the saved copy when it doesn't.
const CACHE = "tstrio-2.7.3-21a5ea2129";
const FILES = ["./", "art-extra.bin", "art.bin", "backup.js", "icon-180.png", "icon-192.png", "icon-512.png", "icon.svg", "index.html", "install.js", "manifest.webmanifest", "mq_js_bundle.js", "sfx/Achievement.mp3", "sfx/Button.wav", "sfx/Deal.mp3", "sfx/Flip-0.wav", "sfx/Flip-1.wav", "sfx/Flip-2.wav", "sfx/Flip-3.wav", "sfx/Flurry-0.mp3", "sfx/Flurry-1.mp3", "sfx/Flurry-10.mp3", "sfx/Flurry-11.mp3", "sfx/Flurry-12.mp3", "sfx/Flurry-13.mp3", "sfx/Flurry-14.mp3", "sfx/Flurry-15.mp3", "sfx/Flurry-16.mp3", "sfx/Flurry-17.mp3", "sfx/Flurry-18.mp3", "sfx/Flurry-19.mp3", "sfx/Flurry-2.mp3", "sfx/Flurry-20.mp3", "sfx/Flurry-21.mp3", "sfx/Flurry-22.mp3", "sfx/Flurry-23.mp3", "sfx/Flurry-24.mp3", "sfx/Flurry-25.mp3", "sfx/Flurry-26.mp3", "sfx/Flurry-27.mp3", "sfx/Flurry-28.mp3", "sfx/Flurry-29.mp3", "sfx/Flurry-3.mp3", "sfx/Flurry-30.mp3", "sfx/Flurry-31.mp3", "sfx/Flurry-4.mp3", "sfx/Flurry-5.mp3", "sfx/Flurry-6.mp3", "sfx/Flurry-7.mp3", "sfx/Flurry-8.mp3", "sfx/Flurry-9.mp3", "sfx/Foundation-1.mp3", "sfx/Foundation-10.mp3", "sfx/Foundation-11.mp3", "sfx/Foundation-12.mp3", "sfx/Foundation-13.mp3", "sfx/Foundation-14.mp3", "sfx/Foundation-15.mp3", "sfx/Foundation-16.mp3", "sfx/Foundation-17.mp3", "sfx/Foundation-18.mp3", "sfx/Foundation-19.mp3", "sfx/Foundation-2.mp3", "sfx/Foundation-20.mp3", "sfx/Foundation-3.mp3", "sfx/Foundation-4.mp3", "sfx/Foundation-5.mp3", "sfx/Foundation-6.mp3", "sfx/Foundation-7.mp3", "sfx/Foundation-8.mp3", "sfx/Foundation-9.mp3", "sfx/Grand.mp3", "sfx/Hint.mp3", "sfx/Invalid.wav", "sfx/Lose.mp3", "sfx/Pair-1.mp3", "sfx/Pair-10.mp3", "sfx/Pair-11.mp3", "sfx/Pair-12.mp3", "sfx/Pair-13.mp3", "sfx/Pair-14.mp3", "sfx/Pair-15.mp3", "sfx/Pair-16.mp3", "sfx/Pair-17.mp3", "sfx/Pair-18.mp3", "sfx/Pair-19.mp3", "sfx/Pair-2.mp3", "sfx/Pair-20.mp3", "sfx/Pair-3.mp3", "sfx/Pair-4.mp3", "sfx/Pair-5.mp3", "sfx/Pair-6.mp3", "sfx/Pair-7.mp3", "sfx/Pair-8.mp3", "sfx/Pair-9.mp3", "sfx/Peak.mp3", "sfx/Pick.wav", "sfx/Place-0.wav", "sfx/Place-1.wav", "sfx/Place-2.wav", "sfx/Place-3.wav", "sfx/Rewind.mp3", "sfx/Select.wav", "sfx/Shuffle.mp3", "sfx/Slide.wav", "sfx/Streak-1.mp3", "sfx/Streak-10.mp3", "sfx/Streak-11.mp3", "sfx/Streak-12.mp3", "sfx/Streak-13.mp3", "sfx/Streak-14.mp3", "sfx/Streak-15.mp3", "sfx/Streak-16.mp3", "sfx/Streak-17.mp3", "sfx/Streak-18.mp3", "sfx/Streak-19.mp3", "sfx/Streak-2.mp3", "sfx/Streak-20.mp3", "sfx/Streak-3.mp3", "sfx/Streak-4.mp3", "sfx/Streak-5.mp3", "sfx/Streak-6.mp3", "sfx/Streak-7.mp3", "sfx/Streak-8.mp3", "sfx/Streak-9.mp3", "sfx/Sweep.mp3", "sfx/Undo.wav", "sfx/Win.mp3", "tstrio.js", "tstrio.wasm", "worker.js"];
let away = false; // the page came from the saved copy: take the rest from there too
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  // (only this game's own old copies: other games may live at the same address)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tstrio-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function answer(req) {
  const kept = await caches.match(req, { ignoreSearch: true, cacheName: CACHE });
  const page = req.mode === "navigate";
  if (page) away = false;
  if (away && kept) return kept;
  // away from the server a request can hang for a minute, so don't wait long for it
  const stop = new AbortController();
  const timer = kept ? setTimeout(() => stop.abort(), 3000) : 0;
  try {
    const r = await fetch(req, { signal: stop.signal });
    clearTimeout(timer);
    if (r.ok || !kept) return r;
  } catch (e) {
    clearTimeout(timer);
    if (!kept) throw e;
  }
  if (page) away = true;
  return kept;
}
self.addEventListener("fetch", e => {
  if (e.request.method === "GET" && new URL(e.request.url).origin === location.origin) e.respondWith(answer(e.request));
});
