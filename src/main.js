import * as THREE from "three";
import { createScenes, clamp, ease, DARK, TINT } from "./scenes.js";
import { createLook } from "./look.js";
import * as sound from "./sound.js";

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(pointer: coarse)").matches;
// the same page without 3D
const plain = () => root.classList.remove("three");

function start() {
  const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const stage = document.querySelector("#stage");
  stage.append(r.domElement);
  r.domElement.addEventListener("webglcontextlost", plain);

  const world = createScenes((t) => r.initTexture(t));
  const look = createLook(r), U = look.U;
  const rt = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: phone ? 2 : 4 }));

  /* ---------- words that type themselves ---------- */

  const secs = [...document.querySelectorAll("main section")].map((el) => {
    const say = el.querySelector(".say"), rest = [...el.querySelectorAll(".more, .links")];
    let ch = [];
    if (say) {
      const text = say.textContent.trim();
      say.innerHTML = `<span class="read"></span><span aria-hidden="true">${text.split(" ").map((w) => `<span class="w">${[...w].map((c) => `<i>${c}</i>`).join("")}</span>`).join(" ")}</span>`;
      say.querySelector(".read").textContent = text;
      ch = [...say.querySelectorAll("i")];
    }
    return { el, ch, rest, t: 0, on: false };
  });
  const marks = [...document.querySelectorAll("#marks button")], prize = document.querySelector("#prize");
  const N = secs.length, STEP = 1.5;

  /* ---------- size ---------- */

  const max = Math.min(devicePixelRatio, phone ? 1.5 : 1.75);
  let vw = 1, vh = 1, unit = 1, quality = 1;
  function size() {
    // the tall height does not change when a phone hides its address bar
    vw = root.clientWidth; vh = stage.clientHeight; unit = vh * STEP;
    const dpr = max * quality, w = Math.round(vw * dpr), h = Math.round(vh * dpr);
    r.setPixelRatio(dpr); r.setSize(vw, vh);
    for (const t of rt) t.setSize(w, h);
    look.size(w, h, dpr); world.size(vw, vh, w, h);
    document.body.style.height = `${(N - 1) * unit + vh}px`;
  }

  /* ---------- pointer ---------- */

  const ptr = { x: 0, y: 0, on: 0, tx: 0, ty: 0, ton: 0 }, tap = { x: 0, y: 0, t: -99 };
  const place = (e) => [(e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2];
  addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; [ptr.tx, ptr.ty] = place(e); ptr.ton = 1; });
  root.addEventListener("pointerleave", () => { ptr.ton = 0; });
  addEventListener("click", (e) => {
    if (e.target.closest("a, button")) return;
    const [x, y] = place(e);
    Object.assign(tap, { x, y, t });
    if (Math.round(q) === 1) world.poke(x, y, t);
    sound.poke();
  });

  /* ---------- one frame ---------- */

  let q = 0, t = 0, v = 0, was = 0, came = 1, hitAt = 0, hitK = 0, flashAt = -9, soft = false, prized = false;

  function hit(spot) {
    hitAt = t; hitK = spot; sound.land();
    // bright hits stay more than a second apart
    soft = t - flashAt > 1.2 && !calm;
    if (soft) flashAt = t;
  }

  function draw(dt) {
    // with reduced motion the scenes stay still
    const T = calm ? 4 : t;
    const k = Math.min(N - 2, Math.floor(q)), f = q - k, wake = clamp((t - 0.15) / 1.3), a = k === 0 ? wake : 1;
    if (Math.abs(q - was) > 1e-5) came = q > was ? 1 : -1;
    const spot = Math.floor(q + 0.22);
    if (spot !== Math.floor(was + 0.22)) hit(spot);
    was = q;

    const first = hitK === 0 && hitAt === 0, since = t - hitAt;
    const age = (i) => (i === hitK ? (first ? t - 0.5 : since) : came < 0 || i < q ? 99 : 0);
    let at;
    if (f >= 0.985) {
      at = world.pose(0, k + 1, T, 1, 0, ptr, q, age(k + 1), v);
      r.setRenderTarget(rt[0]); r.render(world.S[k + 1].scene, at.cam);
    } else {
      const door = world.S[k].door.material.uniforms, open = f > 0.015;
      door.open.value = open ? 1 : 0;
      if (open) {
        const next = world.pose(1, k + 1, T, clamp((f - 0.22) / 0.78), 0, ptr, q, age(k + 1), v);
        r.setRenderTarget(rt[1]); r.render(world.S[k + 1].scene, next.cam);
        door.view.value = rt[1].texture;
      }
      at = world.pose(0, k, T, a, f, ptr, q, f > 0 && k !== hitK ? 99 : age(k), v);
      r.setRenderTarget(rt[0]); r.render(world.S[k].scene, at.cam);
    }

    const e = ease((f - 0.35) / 0.5);
    U.time.value = T;
    U.ta.value.copy(TINT[k][0]).lerp(TINT[k + 1][0], e);
    U.tb.value.copy(TINT[k][1]).lerp(TINT[k + 1][1], e);
    U.lit.value = (DARK[k] ? 1 - e : 0) + (DARK[k + 1] ? e : 0);
    if (f >= 0.985 || f < 0.001) U.c.value.set(0.5, 0.5); else U.c.value.set(clamp(at.x), clamp(at.y));
    U.rc.value.copy(U.c.value);

    // speed of the camera, kick of the landing, and a small fault now and then
    const rush = calm ? 0 : clamp(Math.abs(v) * 0.9) * Math.sin(Math.PI * clamp(f)) ** 1.2;
    const kick = calm || first ? 0 : Math.exp(-since * 4), blip = !calm && t % 5.3 < 0.16 ? 1 : 0;
    U.zoom.value = rush * 0.3 + kick * 0.05;
    U.split.value = rush * 0.018 + kick * 0.012 + blip * 0.004;
    U.dots.value = Math.max(rush * 0.9, kick * 0.5);
    U.slip.value = rush * 0.02 + kick * 0.05 + blip * 0.03;
    let blocks = Math.max(Math.max(0, rush - 0.35) * 0.55, kick * 0.6) + blip * 0.05;

    const lit = t - flashAt, ring = first ? t - 0.5 : since, cut = Math.floor(since / 0.13), cuts = !calm && !first && soft;
    U.flash.value = soft && lit < 1.2 ? Math.exp(-lit * 4.5) : first && !calm ? Math.exp(-(((t - 0.55) * 3.2) ** 2)) : 0;
    U.ring.value = ring * 1.5;
    U.ringOn.value = calm || ring < 0 ? 0 : Math.exp(-ring * 2.6);
    U.neg.value = cuts && since > 0.12 && since < 0.36 ? 1 : 0;
    U.cut.value = cuts && cut < 3 ? [0.7, 0.25, 0.5][cut] : 0;
    if (U.cut.value) U.pic.value = world.cuts[hitK][cut];

    const tapped = t - tap.t;
    if (tapped < 1.4 && tap.t > hitAt + 0.4 && !calm) {
      const z = Math.exp(-tapped * 9);
      U.ring.value = tapped * 1.1; U.ringOn.value = Math.exp(-tapped * 3.4) * 0.8;
      U.rc.value.set(tap.x * 0.5 + 0.5, tap.y * 0.5 + 0.5);
      U.slip.value += z * 0.02; U.split.value += z * 0.006; blocks = Math.max(blocks, z * 0.3);
    }
    U.blocks.value = blocks < 0.03 ? 0 : blocks;
    look.draw(rt[0]);

    secs.forEach((s, i) => {
      const close = 1 - Math.abs(q - i) / 0.16, on = close > 0 && (i > 0 || t > 1.1);
      if (on && !s.on) s.t = 0;
      if (on !== s.on || !s.set) { s.set = true; s.el.classList.toggle("on", on); s.el.style.opacity = 0; }
      s.on = on;
      if (!on) return;
      s.t += dt;
      s.el.style.opacity = clamp(close * 3);
      const head = calm ? 1e3 : Math.floor((s.t - 0.25) / 0.022);
      if (s.head !== head) { s.head = head; s.ch.forEach((c, n) => { c.className = n < head ? "" : n === head ? "now" : "off"; }); }
      s.rest.forEach((el, n) => { el.style.opacity = calm ? 1 : clamp((s.t - 0.35 - s.ch.length * 0.022 - n * 0.12) * 5); });
    });
    marks.forEach((m, i) => { m.style.setProperty("--k", clamp(1 - Math.abs(q - i)).toFixed(2)); if (Math.round(q) === i) m.setAttribute("aria-current", "true"); else m.removeAttribute("aria-current"); });
    const done = q > N - 1.01 && t - hitAt > 1.5;
    if (done !== prized) { prized = done; prize.classList.toggle("on", done); if (done) sound.prize(); }
  }

  /* ---------- scroll ---------- */

  // go is the project the page is heading to on its own
  let go = null, held = false, moved = 0, dir = 1, sy = 0;
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, () => { go = null; held = e === "touchstart"; }, { passive: true });
  for (const e of ["touchend", "touchcancel"]) addEventListener(e, () => { held = false; }, { passive: true });
  marks.forEach((m, i) => m.addEventListener("click", () => { go = i; }));
  secs.forEach((s, i) => s.el.addEventListener("focusin", () => { if (Math.round(q) !== i) go = i; }));

  function scroll(now, dt) {
    const y = scrollY, s = y / unit, off = s - Math.round(s);
    if (go === null && Math.abs(y - sy) > 0.5) { dir = Math.sign(y - sy); moved = now; }
    sy = y;
    // the camera never stays halfway through a hole
    if (go === null && !held && now - moved > 130 && Math.abs(off) > 0.004) go = clamp(Math.abs(off) < 0.07 ? Math.round(s) : dir > 0 ? Math.ceil(s) : Math.floor(s), 0, N - 1);
    if (go === null) return;
    const d = go * unit - y;
    if (calm || Math.abs(d) < 1.5) { scrollTo(0, go * unit); go = null; moved = now; }
    else scrollTo(0, y + Math.sign(d) * Math.max(1, Math.min(Math.abs(d) * (1 - Math.exp(-5 * dt)), Math.max(unit, Math.abs(d)) * 1.1 * dt)));
    sy = scrollY;
  }

  const button = document.querySelector("#sound");
  button.addEventListener("click", () => { const on = sound.toggle(); button.setAttribute("aria-pressed", on); if (on) sound.poke(); });

  const HOME = [1, 2, 4];
  const films = () => world.videos.forEach((e, i) => {
    const need = !calm && !document.hidden && (q < 1 || Math.abs(q - HOME[i]) < 1);
    if (need && e.paused) e.play().catch(() => {}); else if (!need && !e.paused) e.pause();
  });
  document.addEventListener("visibilitychange", () => { films(); sound.hush(document.hidden); });

  /* ---------- go ---------- */

  size();
  addEventListener("resize", size);
  // a reload always starts at the top; a link to a project starts there
  history.scrollRestoration = "manual";
  const asked = performance.getEntriesByType("navigation")[0]?.type === "navigate" ? secs.findIndex((s) => `#${s.el.id}` === location.hash) : -1;
  const from = Math.max(0, asked);
  scrollTo(0, from * unit); sy = scrollY; q = was = hitK = from; if (from) hitAt = 0.3;

  // draw every scene once now, so the first jump does not stutter
  world.S.forEach((o, k) => {
    r.setRenderTarget(rt[1]);
    r.render(o.scene, world.pose(0, k, 0, 1, 0, ptr, k, 99, 0).cam);
    if (o.door) r.render(o.scene, world.pose(0, k, 0, 1, 0.4, ptr, k, 99, 0).cam);
  });

  let last = performance.now(), slow = 0;
  requestAnimationFrame(function loop(now) {
    if (!root.classList.contains("three")) return;
    const gap = (now - last) / 1000, dt = clamp(gap, 0.001, 0.05), k = (x) => 1 - Math.exp(-x * dt);
    last = now; t += dt;
    // fewer pixels when the machine cannot keep up
    slow = gap > 0.024 && gap < 0.2 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && quality > 0.5) { quality *= 0.8; slow = 0; size(); }

    scroll(now, dt);
    const before = q, aim = clamp(scrollY / unit, 0, N - 1);
    q = calm ? Math.round(aim) : clamp(q + (aim - q) * k(8), 0, N - 1);
    if (Math.abs(aim - q) < 2e-4) q = aim;
    v += ((calm ? 0 : (q - before) / dt) - v) * k(12);
    ptr.x += (ptr.tx - ptr.x) * k(7); ptr.y += (ptr.ty - ptr.y) * k(7); ptr.on += (ptr.ton - ptr.on) * k(6);
    films(); draw(dt); sound.rush(Math.abs(v));
    requestAnimationFrame(loop);
  });
}

try { start(); } catch (e) { console.error(e); plain(); }
