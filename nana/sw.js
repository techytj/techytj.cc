// Keeps the whole game on the device, for good.
//
// The copy that is kept changes only when the player asks for it (Updates, in the game).
// Browsers look at this file again by themselves now and then; even if it has changed,
// a new one goes on serving the copy that is already here. If the website is down, gone,
// or belongs to someone else one day, nothing here notices.
//
// "newshound-kept" holds one note saying which copy is in use:
//   { cache, build, version, files, tries, before }
// `before` is the copy from before an update. It is deleted once the new one has started,
// and used again if the new one fails to start twice.
"use strict";
const NOTE = "newshound-kept", NOTE_URL = new URL("kept-note", registration.scope).href;
const at = (f) => new URL(f, registration.scope).href;

const kept = async () => {
  const r = await (await caches.open(NOTE)).match(NOTE_URL);
  return r ? r.json() : null;
};
const note = async (k) => (await caches.open(NOTE)).put(NOTE_URL, new Response(JSON.stringify(k), { headers: { "Content-Type": "application/json" } }));
const whole = async (k) => {
  if (!k || !(await caches.has(k.cache))) return false;
  const have = new Set((await (await caches.open(k.cache)).keys()).map((r) => r.url));
  return k.files.every((f) => have.has(at(f)));
};
const tidy = async () => {
  const k = await kept();
  if (!k) return;
  const keep = [NOTE, k.cache, k.before && k.before.cache];
  for (const c of await caches.keys()) if (c.startsWith("newshound-") && !keep.includes(c)) await caches.delete(c);
};

class Spoiled extends Error {}
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", wasm: "application/wasm", png: "image/png", webmanifest: "application/manifest+json" };
const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

// What the website has now.
const edition = async () => {
  const r = await fetch(at("edition.json"), { cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error("no answer");
  const text = await r.text();
  let e;
  try { e = JSON.parse(text); } catch (x) { throw new Spoiled("not an edition"); }
  const names = e && e.files && Object.keys(e.files);
  const sound = names && names.includes("index.html") && names.includes("newshound.wasm") && /^\d+\.\d+\.\d+$/.test(e.version) && /^[0-9a-f]{12}$/.test(e.build)
    && e.bytes > 0 && names.every((f) => /^[\w-]+(\.[\w-]+)+$/.test(f) && /^[0-9a-f]{64}$/.test(e.files[f]));
  if (!sound) throw new Spoiled("not an edition");
  return e;
};

// Download a whole edition beside the present one, check every file, then switch to it.
const take = async (e, before, tell) => {
  const cache = "newshound-copy-" + e.build + "-" + Date.now().toString(36);
  const files = Object.keys(e.files);
  let got = 0;
  try {
    const c = await caches.open(cache);
    for (const f of files) {
      const r = await fetch(at(f), { cache: "no-store", signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error("no answer");
      const parts = [];
      for (const reader = r.body.getReader(); ;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        tell(Math.min(99, Math.floor(got / e.bytes * 100)));
      }
      const body = await new Blob(parts).arrayBuffer();
      const sum = [...new Uint8Array(await crypto.subtle.digest("SHA-256", body))].map((b) => b.toString(16).padStart(2, "0")).join("");
      if (sum !== e.files[f]) throw new Spoiled(f + " is not what it should be");
      await c.put(at(f), new Response(body, { headers: { "Content-Type": TYPES[f.split(".").pop()] || "application/octet-stream" } }));
    }
    const k = { cache, build: e.build, version: e.version, files, tries: 0, before };
    if (!(await whole(k))) throw new Error("not all of it was kept");
    await note(k);
    return k;
  } catch (x) {
    await caches.delete(cache);
    throw x;
  }
};

// Only one download at a time, however many windows ask.
let taking = null;
const alone = (job) => taking || (taking = job().finally(() => { taking = null; }));

// The first copy, or a new one if the browser has thrown part of it away.
const ensure = () => alone(async () => {
  const k = await kept();
  return (await whole(k)) ? k : take(await edition(), null, () => {});
});

const update = (tell) => alone(async () => {
  const k = await kept(), e = await edition();
  if (k && (await whole(k)) && (e.build === k.build || newer(k.version, e.version))) return { state: k.before ? "ready" : "latest", version: k.version };
  // (a copy that hasn't started yet isn't one to go back to)
  const good = k && (k.before || k), old = (await whole(good)) ? { cache: good.cache, build: good.build, version: good.version, files: good.files, before: null } : null;
  const n = await take(e, old, tell);
  return { state: "ready", version: n.version };
});

self.addEventListener("install", (e) => e.waitUntil(ensure().then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(tidy().then(() => self.clients.claim())));

self.addEventListener("message", (e) => {
  const port = e.ports[0], ask = e.data && e.data.ask;
  if (!port) return;
  if (ask === "kept") e.waitUntil(ensure().then((k) => port.postMessage({ kept: k.version }), () => port.postMessage({ kept: null })));
  if (ask === "update") {
    let last = -1;
    const tell = (percent) => { if (percent !== last) port.postMessage({ state: "fetching", percent: last = percent }); };
    e.waitUntil(update(tell).then((r) => port.postMessage(r), (x) => port.postMessage({ state: x instanceof Spoiled ? "spoiled" : "away" })));
  }
  // The game is up: this copy is good, so the one before it can go.
  if (ask === "started") e.waitUntil(kept().then(async (k) => {
    if (k && k.build === e.data.build && (k.before || k.tries)) { await note({ ...k, tries: 0, before: null }); await tidy(); }
  }));
});

const open = async () => {
  let k = await kept();
  if (k && k.before) {
    if (k.tries >= 2 && (await whole(k.before))) k = { ...k.before, tries: 0 };
    else k.tries++;
    await note(k);
  }
  return k;
};
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const home = u.pathname === new URL(registration.scope).pathname, page = e.request.mode === "navigate";
  e.respondWith((async () => {
    const k = await (page && (home || u.pathname.endsWith("/index.html")) ? open() : kept()).catch(() => null);
    const c = k && (await caches.has(k.cache)) ? await caches.open(k.cache) : null;
    const hit = c && (await c.match(home ? at("index.html") : u.origin + u.pathname, { ignoreVary: true }));
    if (hit) return hit;
    try { return await fetch(e.request); } catch (x) {
      if (page && c) return Response.redirect(registration.scope); // no such page kept: the game, then
      throw x;
    }
  })());
});
