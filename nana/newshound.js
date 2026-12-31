// The browser's side of the game: saved games, the time zone, and starting up.
"use strict";
{
  // The save is kept twice. A browser can hold localStorage back from the disk for a
  // minute, so an app that is swiped away would lose the last words found; IndexedDB
  // is written at once. The newer of the two is the one opened.
  const KEY = "newshound-save";
  let save = null, db = null;
  const stored = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const openSave = async () => {
    let at = 0;
    try { save = localStorage.getItem(KEY); at = +localStorage.getItem(KEY + "-at") || 0; } catch (e) {}
    try {
      const o = indexedDB.open("newshound", 1);
      o.onupgradeneeded = () => o.result.createObjectStore("saves");
      db = await stored(o);
      const kept = await stored(db.transaction("saves").objectStore("saves").get(KEY));
      if (kept && (save === null || kept.at > at)) save = kept.text;
    } catch (e) { console.warn("No IndexedDB", e); }
  };
  const writeSave = (text) => {
    if (text === save) return;
    save = text;
    const at = Date.now();
    try { localStorage.setItem(KEY, text); localStorage.setItem(KEY + "-at", at); } catch (e) { console.warn("Couldn't save", e); }
    try { if (db) db.transaction("saves", "readwrite", { durability: "strict" }).objectStore("saves").put({ text, at }, KEY); } catch (e) { console.warn("Couldn't save", e); }
  };
  // Updates, and whether the game is kept on this device: sw.js does the work.
  // Numbers as in src/update.rs. Nothing is asked of the website until the player does.
  const STATES = { idle: 0, checking: 1, fetching: 2, latest: 3, ready: 4, away: 5, direct: 6, spoiled: 7 };
  const up = { state: 0, percent: 0, version: "", saved: false };
  const canKeep = "serviceWorker" in navigator && window.isSecureContext;
  const set = (state) => { up.state = STATES[state]; canvas.dataset.update = state; };
  const worker = async () => {
    const r = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("sw.js"));
    if (r.active) return r.active;
    return new Promise((ok, no) => {
      const w = r.installing || r.waiting;
      if (!w) return no(new Error("no worker"));
      w.addEventListener("statechange", () => { if (w.state === "activated") ok(w); else if (w.state === "redundant") no(new Error("not kept")); });
    });
  };
  // Ask the worker; `each` sees every answer and says true at the last one. Silence is an error.
  const ask = (w, msg, each) => new Promise((ok, no) => {
    const { port1, port2 } = new MessageChannel();
    let quiet;
    const wait = () => { clearTimeout(quiet); quiet = setTimeout(() => no(new Error("no answer")), 45000); };
    port1.onmessage = (e) => { wait(); if (each(e.data)) { clearTimeout(quiet); port1.close(); ok(); } };
    wait();
    w.postMessage(msg, [port2]);
  });
  const keep = async () => ask(await worker(), { ask: "kept" }, (r) => { up.saved = !!r.kept; canvas.dataset.kept = r.kept || ""; return true; });
  const check = async () => {
    if (up.state === 1 || up.state === 2) return;
    if (!canKeep) return set("direct");
    set("checking");
    try {
      await ask(await worker(), { ask: "update" }, (r) => {
        up.percent = r.percent || 0;
        up.version = r.version || "";
        if (r.state !== "fetching") up.saved = up.saved || r.state === "latest" || r.state === "ready";
        set(r.state);
        return r.state !== "fetching";
      });
    } catch (e) { set("away"); }
  };
  let pending = null; // the save, between asking how long it is and reading it
  miniquad_add_plugin({
    name: "newshound",
    version: 1,
    register_plugin(imports) {
      const bytes = (p, n) => new Uint8Array(wasm_memory.buffer, p, n);
      imports.env.newshound_tz_offset = (secs) => -new Date(secs * 1000).getTimezoneOffset();
      imports.env.newshound_store_len = () => {
        pending = save === null ? null : new TextEncoder().encode(save);
        return pending ? pending.length : -1;
      };
      imports.env.newshound_store_read = (dst) => { if (pending) bytes(dst, pending.length).set(pending); pending = null; };
      imports.env.newshound_store_write = (p, n) => writeSave(new TextDecoder().decode(bytes(p, n).slice()));
      imports.env.newshound_update_check = () => { check(); };
      imports.env.newshound_update_state = () => up.state;
      imports.env.newshound_update_percent = () => up.percent;
      imports.env.newshound_update_version = (dst, max) => {
        const v = new TextEncoder().encode(up.version).slice(0, max);
        bytes(dst, v.length).set(v);
        return v.length;
      };
      imports.env.newshound_update_go = () => location.reload();
      imports.env.newshound_saved = () => (up.saved || !canKeep ? 1 : 0);
      // iPhones have no full screen: without this, asking for it would stop the game
      const c = HTMLCanvasElement.prototype;
      if (!c.requestFullscreen) c.requestFullscreen = () => {};
      if (!document.exitFullscreen) document.exitFullscreen = () => {};
    },
  });

  // Turning an iPad: Safari can settle the page's size after its last resize event, so
  // look before every frame, and match every touch to the picture that is showing.
  const frame = animation;
  animation = function () {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    const w = Math.floor(canvas.clientWidth * dpi_scale()), h = Math.floor(canvas.clientHeight * dpi_scale());
    if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) resize(canvas, wasm_exports.resize);
    frame();
  };
  mouse_relative_position = function (x, y) {
    const r = canvas.getBoundingClientRect();
    return { x: (x - r.left) * canvas.width / (r.width || 1), y: (y - r.top) * canvas.height / (r.height || 1) };
  };
  for (const t of ["gesturestart", "gesturechange", "dblclick", "contextmenu"]) document.addEventListener(t, (e) => e.preventDefault());
  document.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

  // The game is drawing: tell the worker this copy is good.
  const running = canKeep ? caches.match(new URL("kept-note", document.baseURI).href, { cacheName: "newshound-kept" }).then((r) => r && r.json()).catch(() => null) : null;
  const started = async () => {
    const k = await running, w = canKeep && navigator.serviceWorker.controller;
    if (k && w) w.postMessage({ ask: "started", build: k.build }, [new MessageChannel().port2]);
  };

  // Start up. The splash shows how much has really arrived.
  const splash = document.getElementById("splash"), msg = document.getElementById("msg"), bar = document.querySelector("#bar i");
  const fail = (m) => { msg.textContent = m; bar.parentNode.hidden = true; };
  const TOTAL = 2049415;
  window.addEventListener("unhandledrejection", () => { if (!splash.classList.contains("gone")) fail("The presses have jammed. Please reload the page."); });
  if (!window.WebAssembly) fail("This browser is too old to run the game. Please update it.");
  else (async () => {
    const r = await fetch("newshound.wasm");
    if (!r.ok) return fail("The game couldn't be downloaded. Please check your connection and reload.");
    const parts = [];
    let got = 0;
    for (const reader = r.body.getReader(); ;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      bar.style.width = Math.min(100, got / TOTAL * 100) + "%";
    }
    // (a browser whose storage never answers must not keep the game from starting)
    await Promise.race([openSave(), new Promise((ok) => setTimeout(ok, 2500))]);
    load(URL.createObjectURL(new Blob(parts, { type: "application/wasm" })));
    const wait = setInterval(() => {
      if (!wasm_exports) return;
      clearInterval(wait);
      setTimeout(started, 1500);
      setTimeout(() => { splash.classList.add("gone"); canvas.focus(); setTimeout(() => splash.remove(), 600); }, 500);
    }, 60);
  })().catch(() => fail("The game couldn't be downloaded. Please check your connection and reload."));

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (canKeep) keep().catch((e) => console.warn("Not kept on this device yet", e));
}
