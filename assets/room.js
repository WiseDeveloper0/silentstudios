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
    return { scene, wall, rest: { x: rx, y: ry }, cur: { x: rx, y: ry }, goal: { x: rx, y: ry }, visible: true };
  });

  const light = (sc) => {
    if (!sc.wall) return;
    const W = sc.scene.offsetWidth, H = sc.scene.offsetHeight;
    const lx = (sc.cur.x / 100) * W, ly = (sc.cur.y / 100) * H;
    const reach = Math.max(300, Math.min(W, 1400) * 0.5);
    const wr = sc.wall.getBoundingClientRect(), sr = sc.scene.getBoundingClientRect();
    for (const s of sc.wall.children) {
      const x = s.offsetLeft + s.offsetWidth / 2 + (wr.left - sr.left);
      const y = s.offsetTop + s.offsetHeight / 2 + (wr.top - sr.top);
      const d = Math.hypot(x - lx, (y - ly) * 1.25);
      const lit = Math.max(0, 1 - d / reach);
      s.style.setProperty("--lit", Math.pow(lit, 1.6).toFixed(3));
    }
    sc.scene.style.setProperty("--lx", `${sc.cur.x}%`);
    sc.scene.style.setProperty("--ly", `${sc.cur.y}%`);
  };

  const setup = () => {
    walls.forEach(build);
    scenes.forEach(light);
  };
  setup();
  let rT;
  addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(setup, 200); });

  if (fine && !reduce) {
    scenes.forEach((sc) => {
      new IntersectionObserver(([e]) => (sc.visible = e.isIntersecting)).observe(sc.scene);
      sc.scene.addEventListener("pointermove", (e) => {
        const r = sc.scene.getBoundingClientRect();
        // Follow the pointer, but stay on the right two-thirds so the copy never sits in a spotlight.
        sc.goal.x = Math.max(38, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
        sc.goal.y = Math.max(8, Math.min(92, ((e.clientY - r.top) / r.height) * 100));
      });
      sc.scene.addEventListener("pointerleave", () => { sc.goal = { ...sc.rest }; });
    });
    let last = 0;
    const tick = (t) => {
      scenes.forEach((sc) => {
        if (!sc.visible) return;
        const dx = sc.goal.x - sc.cur.x, dy = sc.goal.y - sc.cur.y;
        if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return;
        sc.cur.x += dx * 0.06; sc.cur.y += dy * 0.06;
        // Re-light the slots ~20 times a second; the CSS transition smooths the rest.
        if (t - last > 50) { light(sc); last = t; }
        else sc.scene.style.setProperty("--lx", `${sc.cur.x}%`), sc.scene.style.setProperty("--ly", `${sc.cur.y}%`);
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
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
      <text x="50" y="47" text-anchor="middle" style="font-size:11px;letter-spacing:.12em">${pm.dataset.date || "2026"}</text>
      <text x="50" y="60" text-anchor="middle" style="font-size:7px">SILENT STUDIOS</text>
      ${waves}
    </svg>`;
  });

  /* ---------- The delivery: a letter lifts out, takes the seal, drops into the phone ---------- */
  const delivery = $(".delivery");
  if (delivery && !reduce) {
    const play = () => {
      delivery.classList.remove("play");
      void delivery.offsetWidth; // restart the animation
      delivery.classList.add("play");
    };
    setTimeout(play, 700);
    $(".replay")?.addEventListener("click", play);
  }
});
