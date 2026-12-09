/* ==========================================================
   The night sorting room: builds the pigeonhole walls, moves
   the indigo lamp, lights each bay as you reach it, and plays
   the one authored moment: a letter sealed and delivered.
   ========================================================== */

(window.SS_CONTENT_READY || Promise.resolve()).then(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Small seeded random, so every visit sorts the wall the same way.
  const rng = (seed) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0) % 10000) / 10000;

  /* ---------- Walls ---------- */
  const walls = $$(".wall");
  const build = (wall) => {
    const cs = getComputedStyle(wall);
    const cw = parseFloat(cs.getPropertyValue("--cw")) || wall.firstElementChild?.offsetWidth || 110;
    const cols = Math.ceil(wall.offsetWidth / (cw + 6)) + 1;
    const rows = Math.ceil(wall.offsetHeight / (cw * 0.7 + 6)) + 1;
    const r = rng(Number(wall.dataset.seed) || 11);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cols * rows; i++) {
      const s = document.createElement("span");
      s.className = "slot";
      const roll = r();
      if (roll < 0.34) {
        s.innerHTML = "<i></i>";
        s.style.setProperty("--tilt", `${(r() * 6 - 3).toFixed(1)}deg`);
      } else if (roll < 0.5) {
        s.innerHTML = "<i></i><i></i>";
      } else if (roll < 0.58) {
        s.className = "slot bundle";
        s.innerHTML = "<i></i>";
      }
      frag.appendChild(s);
    }
    wall.replaceChildren(frag);
    wall._cols = cols;
  };

  /* ---------- The lamp ---------- */
  // Each scene has a resting lamp position (data-lamp="x,y" in %). With a mouse, the lamp drifts toward the pointer.
  const scenes = $$(".wall-scene").map((scene) => {
    const wall = $(".wall", scene);
    const [rx, ry] = (scene.dataset.lamp || "74,30").split(",").map(Number);
    return { scene, wall, rest: { x: rx, y: ry }, cur: { x: rx, y: ry }, goal: { x: rx, y: ry }, visible: true, slots: [], W: 0, H: 0, lamp: $(".lamp", scene) };
  });

  // Measure every slot's centre once per layout (setup and real resizes), never while the lamp moves.
  const measure = (sc) => {
    if (!sc.wall) return;
    sc.W = sc.scene.offsetWidth; sc.H = sc.scene.offsetHeight;
    const wr = sc.wall.getBoundingClientRect(), sr = sc.scene.getBoundingClientRect();
    const ox = wr.left - sr.left, oy = wr.top - sr.top;
    sc.slots = [...sc.wall.children].map((el) => ({
      el, lit: -1,
      x: el.offsetLeft + el.offsetWidth / 2 + ox,
      y: el.offsetTop + el.offsetHeight / 2 + oy,
    }));
  };

  // Only the lamp reads --lx/--ly. Writing them on the scene would restyle every slot each frame.
  const moveLamp = (sc) => {
    const el = sc.lamp || sc.scene;
    el.style.setProperty("--lx", `${sc.cur.x}%`);
    el.style.setProperty("--ly", `${sc.cur.y}%`);
  };

  // Pure arithmetic over the cached centres; a slot's style is only written when its light visibly changes.
  const light = (sc) => {
    if (!sc.wall) return;
    const lx = (sc.cur.x / 100) * sc.W, ly = (sc.cur.y / 100) * sc.H;
    const reach = Math.max(300, Math.min(sc.W, 1400) * 0.5);
    for (const s of sc.slots) {
      const d = Math.hypot(s.x - lx, (s.y - ly) * 1.25);
      const lit = Math.pow(Math.max(0, 1 - d / reach), 1.6);
      if (Math.abs(lit - s.lit) < 0.01) continue;
      s.lit = lit;
      s.el.style.setProperty("--lit", lit.toFixed(3));
    }
    moveLamp(sc);
  };

  // Stacked (phone-width) layouts put the copy on top and the phone below, so the lamp rests
  // over the phone instead: the light pools where the wall is still visible.
  const stacked = matchMedia("(max-width: 900px)");
  const rest = (sc) => {
    const [rx, ry] = (sc.scene.dataset.lamp || "74,30").split(",").map(Number);
    const phone = stacked.matches && $(".phone", sc.scene);
    if (!phone) return { x: rx, y: ry };
    const p = phone.getBoundingClientRect(), s = sc.scene.getBoundingClientRect();
    return {
      x: Math.min(92, ((p.left + p.width * 0.8 - s.left) / s.width) * 100),
      y: ((p.top + p.height * 0.35 - s.top) / s.height) * 100,
    };
  };

  const setup = () => {
    walls.forEach(build);
    scenes.forEach(measure);
    scenes.forEach((sc) => {
      sc.rest = rest(sc);
      sc.cur = { ...sc.rest };
      sc.goal = { ...sc.rest };
      light(sc);
    });
  };
  setup();
  // Fonts and images can change a scene's size after setup: re-measure (cheap) without rebuilding the wall.
  if ("ResizeObserver" in window) {
    scenes.forEach((sc) => {
      let first = true;
      new ResizeObserver(() => { if (first) { first = false; return; } measure(sc); light(sc); }).observe(sc.scene);
    });
  }
  // iOS Safari fires "resize" every time the toolbar shows or hides while scrolling. The wall only
  // depends on width (scenes are sized by content and svh), so ignore height-only changes.
  let rT, lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(rT);
    rT = setTimeout(setup, 200);
  });

  if (fine && !reduce) {
    // The loop only runs while a lamp is still travelling toward its goal; once every visible lamp
    // has settled it stops, and the next pointer move starts it again.
    let raf = 0, last = 0;
    const tick = (t) => {
      raf = 0;
      let moving = false;
      scenes.forEach((sc) => {
        if (!sc.visible) return;
        const dx = sc.goal.x - sc.cur.x, dy = sc.goal.y - sc.cur.y;
        if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return;
        moving = true;
        sc.cur.x += dx * 0.06; sc.cur.y += dy * 0.06;
        // Re-light the slots ~20 times a second; the CSS transition smooths the rest.
        if (t - last > 50) { light(sc); last = t; }
        else moveLamp(sc);
      });
      if (moving) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    scenes.forEach((sc) => {
      new IntersectionObserver(([e]) => { sc.visible = e.isIntersecting; if (sc.visible) wake(); }).observe(sc.scene);
      sc.scene.addEventListener("pointermove", (e) => {
        const r = sc.scene.getBoundingClientRect();
        // Follow the pointer, but stay on the right two-thirds so the copy never sits in a spotlight.
        sc.goal.x = Math.max(38, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
        sc.goal.y = Math.max(8, Math.min(92, ((e.clientY - r.top) / r.height) * 100));
        wake();
      });
      sc.scene.addEventListener("pointerleave", () => { sc.goal = { ...sc.rest }; wake(); });
    });
  }

  /* ---------- Looping demo details rest while their phones are off screen ---------- */
  if ("IntersectionObserver" in window) {
    $$(".phone-pair").forEach((pair) => {
      pair.classList.add("resting");
      new IntersectionObserver(([e]) => pair.classList.toggle("resting", !e.isIntersecting), { rootMargin: "120px 0px" }).observe(pair);
    });
  }

  /* ---------- Bays brighten as you reach them ---------- */
  const bays = $$(".bay");
  if (!("IntersectionObserver" in window) || reduce) bays.forEach((b) => b.classList.add("lit"));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("lit"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    bays.forEach((b) => io.observe(b));
  }

  /* ---------- The recreated app screens play their entrance once in view ---------- */
  const reveals = $$(".reveal");
  if (!("IntersectionObserver" in window) || reduce) reveals.forEach((el) => el.classList.add("in"));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.2 });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- Postmarks ---------- */
  $$(".postmark[data-text]").forEach((pm, n) => {
    const id = `pm-${n}`;
    const text = pm.dataset.text.toUpperCase();
    const waves = [0, 1, 2, 3, 4].map((i) => {
      const y = 30 + i * 10;
      return `<path d="M104 ${y} q8 -5 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
    }).join("");
    pm.innerHTML = `<svg viewBox="0 0 190 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="50" cy="50" r="31" fill="none" stroke="currentColor" stroke-width="1"/>
      <defs><path id="${id}" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0"/></defs>
      <text><textPath href="#${id}" startOffset="0">${text} · ${text} ·</textPath></text>
      <text class="pm-date" x="50" y="47" text-anchor="middle" style="font-size:11px;letter-spacing:.12em">${pm.dataset.date || "2026"}</text>
      <text x="50" y="60" text-anchor="middle" style="font-size:7px">SILENT STUDIOS</text>
      ${waves}
    </svg>`;
  });

  /* ---------- Nearby: the lamp dims as the bay arrives, then the terminal powers on ---------- */
  // Set from script so the terminal is never left dark when the script doesn't run.
  $(".mesh-sec")?.classList.add("scene");

  /* ---------- The delivery: a letter lifts out of a real slot, takes the seal, drops into the phone ---------- */
  const delivery = $(".delivery");
  if (delivery && !reduce) {
    const envelope = $(".envelope", delivery);
    const heroWall = $(".wall", delivery.closest(".wall-scene") || document);
    let emptied = null;

    // The best-lit letter on screen that isn't hidden behind the phone or the copy.
    const pickSlot = () => {
      if (!heroWall) return null;
      const phone = $(".phone", delivery.parentElement)?.getBoundingClientRect();
      const copy = $(".hero-copy")?.getBoundingClientRect();
      const over = (a, b) => b && a.right > b.left - 12 && a.left < b.right + 12 && a.bottom > b.top - 12 && a.top < b.bottom + 12;
      let best = null, bestLit = 0.12;
      for (const s of heroWall.children) {
        if (s === emptied || !s.firstElementChild) continue;
        const lit = parseFloat(s.style.getPropertyValue("--lit")) || 0;
        if (lit <= bestLit) continue;
        const r = s.getBoundingClientRect();
        if (r.top < 70 || r.bottom > innerHeight || over(r, phone) || over(r, copy)) continue;
        best = s; bestLit = lit;
      }
      return best;
    };

    // FLIP: measure the chosen letter against the envelope's resting box, and start the lift from there.
    const aim = () => {
      emptied?.classList.remove("empty-out"); // a fresh letter has been sorted back in
      emptied = pickSlot();
      if (!emptied) { ["--sx", "--sy", "--ss"].forEach((p) => envelope.style.removeProperty(p)); return; }
      const from = emptied.firstElementChild.getBoundingClientRect();
      const to = envelope.getBoundingClientRect();
      envelope.style.setProperty("--sx", `${(from.left + from.width / 2 - (to.left + to.width / 2)).toFixed(1)}px`);
      envelope.style.setProperty("--sy", `${(from.top + from.height / 2 - (to.top + to.height / 2)).toFixed(1)}px`);
      envelope.style.setProperty("--ss", (from.width / to.width).toFixed(3));
      envelope.style.setProperty("--st", emptied.style.getPropertyValue("--tilt") || "-2deg");
      emptied.classList.add("empty-out");
    };

    const play = () => {
      delivery.classList.remove("play");
      void delivery.offsetWidth; // restart the animation (and measure the envelope at rest)
      aim();
      delivery.classList.add("play");
    };
    // Play once the phone is properly in view: at load on wide screens, after a scroll on phones.
    const stage = delivery.closest(".hero-stage") || delivery.parentElement;
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setTimeout(play, 600);
      }, { threshold: 0.55 });
      io.observe(stage);
    } else setTimeout(play, 700);
    $(".replay")?.addEventListener("click", play);
  }
});
