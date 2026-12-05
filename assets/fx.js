/* ==========================================================
   SilentStudios — interactive effects
   3D runway landing, agentic build demo, kinetic type,
   3D card tilt, velocity marquee, custom cursor, footer type.
   Everything is skipped for visitors who prefer reduced motion.
   ========================================================== */

(window.SS_CONTENT_READY || Promise.resolve()).then(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const onScreen = (el, cb) => new IntersectionObserver(([e]) => cb(e.isIntersecting)).observe(el);

  /* ---------- Scroll progress bar ---------- */
  if ($(".hero, .runway")) {
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    document.body.appendChild(bar);
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
  }

  /* ---------- Hero particle sculpture ---------- */
  (() => {
    const hero = $(".hero");
    const canvas = $(".hero-particles");
    if (!hero || !canvas || reduce) return;
    const ctx = canvas.getContext("2d");
    const caption = $(".hero-shape-caption");

    // 24×24 outline icons the particles morph between
    const SHAPES = [
      { label: "✉ Letters", d: "M3 6.5h18v11H3Z M3 7l9 6.5L21 7" },
      { label: "💬 Chats", d: "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4 4v-4A2 2 0 0 1 4 14Z M8 10h.01M12 10h.01M16 10h.01" },
      { label: "♡ Made with care", d: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" },
      { label: "⬡ Kraylus", d: "M12 3 20 7.5v9L12 21l-8-4.5v-9Z M12 3v18M4 7.5l16 9M20 7.5l-16 9" },
      { label: "✦ Delight", d: "M12 2.5l2.2 7.3 7.3 2.2-7.3 2.2L12 21.5l-2.2-7.3L2.5 12l7.3-2.2Z" },
    ];
    const N = innerWidth < 820 ? 520 : 1100;
    const S = 240;
    const off = document.createElement("canvas");
    off.width = off.height = S;
    const octx = off.getContext("2d", { willReadFrequently: true });
    const sample = (d) => {
      octx.clearRect(0, 0, S, S);
      octx.save();
      octx.scale(S / 24, S / 24);
      octx.lineWidth = 1.5;
      octx.lineJoin = octx.lineCap = "round";
      octx.strokeStyle = "#fff";
      octx.stroke(new Path2D(d));
      octx.restore();
      const data = octx.getImageData(0, 0, S, S).data;
      const pts = [];
      for (let y = 0; y < S; y += 2)
        for (let x = 0; x < S; x += 2) if (data[(y * S + x) * 4 + 3] > 128) pts.push([x / S - 0.5, y / S - 0.5]);
      for (let i = pts.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [pts[i], pts[j]] = [pts[j], pts[i]];
      }
      return Array.from({ length: N }, (_, i) => pts[i % pts.length]);
    };
    const targets = SHAPES.map((s) => sample(s.d));
    const colors = ["245,198,209", "168,236,240", "251,238,241", "236,159,178"];
    const P = Array.from({ length: N }, (_, i) => ({
      x: 0, y: 0, vx: 0, vy: 0,
      c: colors[i % colors.length],
      s: Math.random() * 1.6 + 1,
      ph: Math.random() * Math.PI * 2,
    }));

    let w, h, cx, cy, size, alpha;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.offsetWidth; h = canvas.offsetHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wide = w >= 1000;
      // Phones/tablets: the sculpture gets its own space under the buttons (see .hero padding)
      cx = wide ? w * 0.78 : w * 0.5;
      cy = wide ? h * 0.4 : h - 190;
      size = wide ? Math.min(w * 0.28, h * 0.5, 420) : Math.min(w * 0.62, 250);
      alpha = 1;
      if (caption) {
        caption.style.left = `${cx}px`;
        caption.style.top = `${cy - size * 0.5 - (wide ? 52 : 40)}px`;
      }
    };
    resize();
    P.forEach((p) => { p.x = Math.random() * w; p.y = Math.random() * h; });
    addEventListener("resize", resize);

    let shape = 0, lastMorph = performance.now(), mx = -1e4, my = -1e4, visible = true;
    const ripples = [];
    const showCaption = () => {
      if (!caption) return;
      caption.classList.remove("show");
      void caption.offsetWidth;
      caption.textContent = SHAPES[shape].label;
      caption.classList.add("show");
    };
    const next = () => { shape = (shape + 1) % SHAPES.length; lastMorph = performance.now(); showCaption(); };
    showCaption();

    const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    hero.addEventListener("pointermove", (e) => { [mx, my] = local(e); });
    hero.addEventListener("pointerleave", () => { mx = my = -1e4; });
    // Touch: dragging a finger through the sculpture scatters it
    let touchTimer = 0;
    const touch = (e) => {
      const t0 = e.touches[0];
      if (!t0) return;
      [mx, my] = local(t0);
      clearTimeout(touchTimer);
    };
    hero.addEventListener("touchstart", touch, { passive: true });
    hero.addEventListener("touchmove", touch, { passive: true });
    hero.addEventListener("touchend", () => { touchTimer = setTimeout(() => (mx = my = -1e4), 250); }, { passive: true });
    // Tilting the phone sways the sculpture (where the browser allows it)
    let tilt = 0;
    addEventListener("deviceorientation", (e) => {
      if (e.gamma != null) tilt = clamp(e.gamma / 45, -1, 1) * 0.6;
    });
    hero.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      const [x, y] = local(e);
      P.forEach((p) => {
        const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) + 1;
        const f = Math.min(2600 / d, 42) * (0.5 + Math.random());
        p.vx += (dx / d) * f; p.vy += (dy / d) * f;
      });
      ripples.push({ x, y, t: 0 });
      next();
    });
    onScreen(hero, (v) => (visible = v));

    const loop = (t) => {
      requestAnimationFrame(loop);
      if (!visible) return;
      if (t - lastMorph > 5200) next();
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const tg = targets[shape];
      const rot = Math.sin(t * 0.0006) * 0.55 + tilt, cos = Math.cos(rot), sin = Math.sin(rot);
      for (let i = 0; i < N; i++) {
        const p = P[i], u = tg[i];
        const persp = 1 / (1 + u[0] * sin * 0.9);
        const tx = cx + u[0] * cos * size * persp + Math.sin(t * 0.002 + p.ph) * 2.2;
        const ty = cy + u[1] * size * persp + Math.cos(t * 0.0017 + p.ph) * 2.2;
        p.vx += (tx - p.x) * 0.012;
        p.vy += (ty - p.y) * 0.012;
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 16900) {
          const d = Math.sqrt(d2) + 0.1, f = ((130 - d) / 130) * 3.4;
          p.vx += (dx / d) * f; p.vy += (dy / d) * f;
        }
        p.vx *= 0.88; p.vy *= 0.88;
        p.x += p.vx; p.y += p.vy;
        const sp = Math.min(Math.hypot(p.vx, p.vy) / 6, 1);
        const s = p.s * persp * (1 + sp * 1.2);
        ctx.fillStyle = `rgba(${p.c},${(0.7 + 0.3 * sp) * alpha * (0.7 + 0.3 * persp)})`;
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.t += 0.025;
        if (r.t >= 1) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(168,236,240,${(1 - r.t) * 0.6})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.t * 260, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    };
    requestAnimationFrame(loop);
  })();

  /* ---------- Kinetic headline: letters jump on hover, heading tilts ---------- */
  (() => {
    const h1 = $(".hero h1");
    if (!h1 || reduce) return;
    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    $$("[data-c]", h1).forEach((el) => {
      if (el.tagName === "EM") return; // keep the gradient word intact
      const words = el.textContent.split(/(\s+)/);
      el.textContent = "";
      words.forEach((wd) => {
        if (!wd.trim()) { el.appendChild(document.createTextNode(" ")); return; }
        const word = document.createElement("span");
        word.className = "wd";
        word.setAttribute("aria-hidden", "true");
        [...wd].forEach((ch) => {
          const c = document.createElement("span");
          c.className = "ch";
          c.textContent = ch;
          c.addEventListener("pointerenter", () => {
            c.classList.remove("pop");
            void c.offsetWidth;
            c.classList.add("pop");
          });
          word.appendChild(c);
        });
        el.appendChild(word);
      });
    });
    const chars = $$(".ch", h1);
    const pop = (c) => { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); };
    const wave = () => chars.forEach((c, i) => setTimeout(() => pop(c), i * 45));
    setTimeout(wave, 1300);
    h1.addEventListener("click", wave);
    if (!fine) {
      let heroVisible = true;
      onScreen(h1, (v) => (heroVisible = v));
      setInterval(() => heroVisible && !document.hidden && wave(), 7000);
      return;
    }
    const hero = h1.closest(".hero");
    hero.addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      h1.style.transform = `perspective(1200px) rotateY(${x * 7}deg) rotateX(${-y * 5}deg)`;
    });
    hero.addEventListener("pointerleave", () => (h1.style.transform = ""));
  })();

  /* ---------- Home runway: the whole page is one floor the camera flies along ----------
     Keyframes stop over each floor (panning across tall ones) and the last floor lands flat.
     Curved connectors link margin labels to [data-note] things on the floor in view. */
  (() => {
    const rw = $(".runway");
    if (!rw) return;
    const plane = $(".rw-plane", rw);
    const floors = $$(".rw-floor", rw);
    const caps = $$(".rw-cap", rw);
    const hero = $(".rw-hero", rw);
    const dist = $(".rw-dist", rw);
    const index = $$(".rw-index button", rw);
    const links = $(".rw-links", rw);
    const notesBox = $(".rw-notes", rw);
    const keyOf = floors.map((f) => f.dataset.key);
    const floorOf = (el) => floors.findIndex((f) => f.contains(el));

    if (reduce) {
      rw.classList.add("static");
      caps.forEach((c) => c.classList.add("on"));
      index.forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.go)?.scrollIntoView() || floors[keyOf.indexOf(b.dataset.go)]?.scrollIntoView()));
      return;
    }

    const TRAVEL = 58, PARK_DECO = 50, PARK_REAL = 34, UNIT = 0.85; // UNIT: viewport heights of scroll per keyframe step
    let K = [], segs = [], total = 1, vh = innerHeight, k = 1, firstK = [];

    /* ----- Measure floors and build camera keyframes ----- */
    function layout() {
      vh = innerHeight;
      const W = Math.min(1000, Math.round(innerWidth * 0.94));
      k = W / 1000;
      rw.style.setProperty("--W", `${W}px`);
      rw.style.setProperty("--k", k.toFixed(4));
      const H = plane.offsetHeight, anchorY = vh * 1.06;
      K = []; firstK = [];
      floors.forEach((f, i) => {
        const D = H - (f.offsetTop + f.offsetHeight), h = f.offsetHeight;
        firstK[i] = K.length;
        if (i === floors.length - 1) {
          // Touchdown: lie flat, with the whole floor (or its top, then its bottom) on screen.
          const top = D + h - (anchorY - 84), bottom = D - (anchorY - vh + 12);
          if (top <= bottom) K.push({ y: (top + bottom) / 2, T: 0, f: i });
          else { K.push({ y: bottom, T: 0, f: i }); K.push({ y: top, T: 0, f: i }); } // title first, then glide up to the form
          return;
        }
        const T = f.classList.contains("rw-real") ? PARK_REAL : PARK_DECO;
        const c = Math.cos((T * Math.PI) / 180);
        const start = D - (vh * 0.2) / c;            // near edge (with its title) in the lower part of the view
        const view = (vh * 1.05) / c;               // how much floor fits on screen at this tilt
        K.push({ y: start, T, f: i });
        const end = D + h - view;                   // pan until the far end has come into view
        if (end > start + 60) K.push({ y: end, T, f: i });
      });
      segs = [];
      total = 0;
      for (let i = 0; i < K.length - 1; i++) {
        const a = K[i], b = K[i + 1];
        const pan = a.f === b.f;
        const w = pan ? Math.max(0.35, Math.abs(b.y - a.y) / (vh * 0.9)) : 1.15;
        segs.push({ a, b, pan, w, at: total });
        total += w;
      }
      rw.style.height = `${Math.round(total * vh * UNIT + vh)}px`;
      schedule();
    }

    const smooth = (u) => { const t = clamp((u - 0.12) / 0.76); return t * t * (3 - 2 * t); };
    let raf = 0, active = -1, shownNotes = -1;
    const S = {}; // current camera state

    function camera() {
      const r = rw.getBoundingClientRect();
      const span = rw.offsetHeight - vh;
      const u = clamp(-r.top / Math.max(1, span)) * total;
      let seg = segs[segs.length - 1];
      for (const sg of segs) if (u <= sg.at + sg.w) { seg = sg; break; }
      const t = clamp((u - seg.at) / seg.w);
      const e = seg.pan ? t : smooth(t);
      const y = seg.a.y + (seg.b.y - seg.a.y) * e;
      const base = seg.a.T + (seg.b.T - seg.a.T) * e;
      const T = seg.pan ? base : base + (Math.max(TRAVEL, base) - base) * Math.sin(Math.PI * e) * 0.7;
      const f = seg.pan ? seg.a.f : (e < 0.5 ? seg.a.f : seg.b.f);
      // settle: 1 when parked over a floor, 0 mid-flight.
      return { u, y, T, f, settle: seg.pan ? 1 : clamp(Math.abs(e - 0.5) * 2.6 - 0.3) };
    }

    function render() {
      raf = 0;
      const r = rw.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const c = camera();
      plane.style.setProperty("--y", `${c.y.toFixed(1)}px`);
      rw.style.setProperty("--tilt", `${c.T.toFixed(2)}deg`);
      rw.style.setProperty("--m", c.T < 4 ? "1" : "0");
      const first = segs[0] ? clamp(c.u / segs[0].w) : 1;
      rw.style.setProperty("--shift", innerWidth > 1000 ? `${((1 - first) * innerWidth * 0.24).toFixed(1)}px` : "0px");
      const heroOn = clamp(1 - c.u * 1.8);
      hero.style.setProperty("--hero", heroOn.toFixed(3));
      rw.style.setProperty("--hero", heroOn.toFixed(3));
      c.settle *= 1 - heroOn;
      hero.style.visibility = c.u > 0.6 ? "hidden" : "visible";
      if (dist) dist.textContent = Math.max(0, Math.round(c.y)).toLocaleString();
      if (c.f !== active) {
        active = c.f;
        wake(active);
        wake(active + 1);
        floors.forEach((fl, i) => $$(".build-demo", fl).forEach((d) => d.dispatchEvent(new CustomEvent(i === active ? "ss:show" : "ss:hide"))));
        caps.forEach((cp) => cp.classList.toggle("on", cp.dataset.key === keyOf[active]));
        index.forEach((b) => b.setAttribute("aria-current", String(b.dataset.go === keyOf[active])));
      }
      drawNotes(c);
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(render); };

    /* ----- Waking a floor: fade-ins and count-ups that would normally wait for a scroll observer ----- */
    function wake(i) {
      const fl = floors[i];
      if (!fl || fl.dataset.awake) return;
      fl.dataset.awake = "1";
      $$(".reveal", fl).forEach((el) => el.classList.add("in"));
      $$("[data-count]", fl).forEach((el) => {
        const target = +el.dataset.count, suffix = el.dataset.suffix || "", t0 = performance.now();
        const tick = (now) => {
          const p = Math.min((now - t0) / 1400, 1);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }

    /* ----- Connectors ----- */
    const NS = "http://www.w3.org/2000/svg";
    const pool = [];
    const labelFor = (i) => {
      while (pool.length <= i) {
        const lab = document.createElement("span"); lab.className = "rw-note"; notesBox.appendChild(lab);
        const path = document.createElementNS(NS, "path"), dot = document.createElementNS(NS, "circle"), end = document.createElementNS(NS, "circle");
        dot.setAttribute("r", "2.6"); end.setAttribute("r", "3.5"); end.setAttribute("class", "end");
        links.append(path, dot, end);
        pool.push({ lab, path, dot, end });
      }
      return pool[i];
    };
    const idxPath = document.createElementNS(NS, "path");
    idxPath.setAttribute("class", "idx");
    links.appendChild(idxPath);

    function drawNotes(c) {
      const narrow = innerWidth < 760;
      const els = narrow ? [] : $$("[data-note]", floors[c.f]);
      const vis = c.settle;
      const placed = { l: [], r: [] };
      let used = 0;
      els.forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.width < 4 || b.bottom < 70 || b.top > vh - 40) return;
        const side = el.dataset.side === "r" ? "r" : "l";
        const tx = side === "l" ? Math.max(b.left, 8) : Math.min(b.right, innerWidth - 8);
        const ty = clamp(b.top + b.height * 0.4, 90, vh - 60);
        let ly = clamp(ty - 40, 96, vh - (side === "r" ? 260 : 240));
        for (const y of placed[side]) if (Math.abs(ly - y) < 58) ly = y + 58;
        placed[side].push(ly);
        const o = labelFor(used++);
        const lx = side === "l" ? 24 : innerWidth - 24;
        o.lab.textContent = el.dataset.note;
        o.lab.className = `rw-note ${side}`;
        o.lab.style.left = side === "l" ? `${lx}px` : "auto";
        o.lab.style.right = side === "r" ? `${innerWidth - lx}px` : "auto";
        o.lab.style.top = `${ly}px`;
        const sx = side === "l" ? lx + 26 : lx - 26, sy = ly + 24;
        const mx = (sx + tx) / 2;
        o.path.setAttribute("d", `M${sx},${sy} C${mx},${sy} ${mx},${ty} ${tx},${ty}`);
        o.dot.setAttribute("cx", sx); o.dot.setAttribute("cy", sy);
        o.end.setAttribute("cx", tx); o.end.setAttribute("cy", ty);
        for (const n of [o.lab, o.path, o.dot, o.end]) n.style.opacity = vis.toFixed(2);
      });
      for (let i = used; i < pool.length; i++) for (const n of Object.values(pool[i])) n.style.opacity = "0";
      // The index entry for this floor reaches over to its standing title.
      const btn = index[c.f], title = $(".rw-title", floors[c.f]);
      if (!narrow && btn && title) {
        const a = btn.getBoundingClientRect(), t = title.getBoundingClientRect();
        if (t.width > 4 && t.top < vh && t.bottom > 60) {
          const sx = a.right + 8, sy = a.top + a.height / 2, tx = t.left, ty = t.top + t.height * 0.55;
          idxPath.setAttribute("d", `M${sx},${sy} C${sx + 90},${sy} ${tx - 120},${ty} ${tx},${ty}`);
          idxPath.style.opacity = (vis * 0.9).toFixed(2);
        } else idxPath.style.opacity = "0";
      } else idxPath.style.opacity = "0";
    }

    /* ----- Jumping to a floor: index, #anchors (also from other pages) and keyboard focus ----- */
    const scrollToFloor = (i, smoothly = true) => {
      if (i < 0) return;
      const at = segs.find((sg) => sg.a === K[firstK[i]])?.at ?? (firstK[i] === K.length - 1 ? total : 0);
      const top = rw.getBoundingClientRect().top + scrollY + (at / total) * (rw.offsetHeight - vh);
      scrollTo({ top, behavior: smoothly ? "smooth" : "auto" });
    };
    index.forEach((b) => b.addEventListener("click", () => scrollToFloor(keyOf.indexOf(b.dataset.go))));
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"], a[href^="index.html#"]');
      if (!a) return;
      const id = a.getAttribute("href").split("#")[1];
      const el = id && document.getElementById(id);
      if (!el || !rw.contains(el) || el === rw) return;
      e.preventDefault();
      scrollToFloor(floorOf(el));
      history.replaceState(null, "", `#${id}`);
    });
    rw.addEventListener("focusin", (e) => {
      const i = floorOf(e.target);
      if (i >= 0 && i !== active) scrollToFloor(i, false);
    });

    layout();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", layout);
    addEventListener("load", () => {
      layout();
      const el = location.hash && document.getElementById(location.hash.slice(1));
      if (el && rw.contains(el) && el !== rw) scrollToFloor(floorOf(el), false);
    });
    // Images and fonts change floor heights; re-measure when they settle.
    new ResizeObserver(() => layout()).observe(plane);
  })();

  /* ---------- Agentic build: an agent writes a letter card while it assembles ---------- */
  (() => {
    const demo = $(".build-demo");
    if (!demo) return;
    const code = $(".bd-code code", demo);
    const status = $(".bd-status", demo);
    const log = $(".bd-log-line", demo);
    const card = $(".bd-card", demo);
    const cursor = $(".bd-cursor", demo);
    const preview = $(".bd-preview", demo);
    const replay = $(".bd-replay", demo);
    const piece = (name) => $(`.p-${name}`, card);
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const tok = (cls, text) => [cls, text];
    const ind = tok("txt", "  ");

    // Each line is typed as plain text, then shown highlighted.
    const steps = [
      { status: "Agent · planning", log: "Plan: a letter card with a greeting, a message, a wax seal and a send button.", pause: 1200 },
      { status: "Agent · writing layout", log: "Writing the structure…",
        line: [tok("tag", "<article"), tok("attr", " class"), tok("tag", "="), tok("str", '"letter"'), tok("tag", ">")], piece: "frame" },
      { line: [ind, tok("tag", "<h4>"), tok("txt", "Dear Maya,"), tok("tag", "</h4>")], piece: "head" },
      { line: [ind, tok("tag", "<p>"), tok("txt", "Thank you for every late-night call…"), tok("tag", "</p>")], piece: "body" },
      { line: [ind, tok("tag", "<span"), tok("attr", " class"), tok("tag", "="), tok("str", '"seal"'), tok("tag", ">"), tok("txt", "S"), tok("tag", "</span>")], piece: "seal" },
      { line: [ind, tok("tag", "<button>"), tok("txt", "Send letter"), tok("tag", "</button>")], piece: "btn" },
      { line: [tok("tag", "</article>")] },
      { status: "Agent · styling", log: "Applying EpistleChat's paper and ink…",
        line: [tok("sel", ".letter"), tok("txt", " { "), tok("prop", "background"), tok("txt", ": "), tok("val", "var(--paper)"), tok("txt", "; }")],
        target: "frame", apply: () => card.classList.add("styled") },
      { status: "Agent · adding motion", log: "Adding the wax-seal stamp and a little tilt…",
        line: [tok("sel", ".seal"), tok("txt", " { "), tok("prop", "animation"), tok("txt", ": "), tok("val", "stamp 240ms ease-out"), tok("txt", "; }")],
        target: "seal", apply: () => { const s = piece("seal"); s.classList.remove("stamp"); void s.offsetWidth; s.classList.add("stamp"); } },
      { line: [tok("sel", ".letter:hover"), tok("txt", " { "), tok("prop", "transform"), tok("txt", ": "), tok("val", "rotateY(-6deg)"), tok("txt", "; }")],
        target: "frame", apply: () => card.classList.add("alive") },
      { status: "Agent · testing on iPhone", checks: ["builds", "0 errors", "60 fps", "VoiceOver labels"] },
      { status: "✓ Shipped", log: '<span class="ok">Shipped quietly.</span>', ship: true },
    ];

    let run = 0, visible = false, started = false, loopTimer = 0;
    const sleep = (ms, id) => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no()), ms));
    const highlighted = (line) => line.map(([cls, text]) => `<span class="tk-${cls}">${esc(text)}</span>`).join("");

    const moveTo = (name) => {
      const el = piece(name);
      if (!el) return;
      const pr = preview.getBoundingClientRect(), er = el.getBoundingClientRect();
      cursor.style.setProperty("--cx", `${er.left - pr.left + er.width * 0.55}px`);
      cursor.style.setProperty("--cy", `${er.top - pr.top + er.height * 0.5}px`);
    };
    const click = () => { cursor.classList.remove("click"); void cursor.offsetWidth; cursor.classList.add("click"); };

    const reset = () => {
      code.innerHTML = "";
      card.classList.remove("styled", "alive");
      $$(".p", card).forEach((p) => p.classList.remove("in", "stamp"));
      demo.classList.remove("shipped");
      status.textContent = "Agent · planning";
      log.innerHTML = "";
    };

    const play = async () => {
      const id = ++run;
      clearTimeout(loopTimer);
      reset();
      try {
        for (const step of steps) {
          if (step.status) status.textContent = step.status;
          if (step.log) log.innerHTML = step.log;
          if (step.line) {
            const target = step.piece || step.target;
            if (target) moveTo(target);
            const el = document.createElement("span");
            el.className = "bd-line typing";
            code.appendChild(el);
            const plain = step.line.map(([, t]) => t).join("");
            const per = Math.min(26, 700 / plain.length);
            for (let c = 1; c <= plain.length; c++) {
              el.textContent = plain.slice(0, c);
              await sleep(per, id);
            }
            el.innerHTML = highlighted(step.line);
            el.classList.remove("typing");
            if (target) click();
            if (step.piece) piece(step.piece).classList.add("in");
            if (step.apply) step.apply();
            await sleep(step.apply ? 700 : 320, id);
          }
          if (step.checks) {
            log.innerHTML = "";
            for (const check of step.checks) {
              await sleep(420, id);
              log.innerHTML += `<span class="ok">✓</span> ${check} &nbsp; `;
            }
            await sleep(500, id);
          }
          if (step.ship) {
            demo.classList.add("shipped");
            // Rest in the corner, out of the way.
            cursor.style.setProperty("--cx", `${preview.clientWidth - 46}px`);
            cursor.style.setProperty("--cy", `${preview.clientHeight - 42}px`);
          }
          if (step.pause) await sleep(step.pause, id);
        }
        // Play again after a breather, but only while it's on screen.
        loopTimer = setTimeout(() => { if (visible && id === run) play(); else started = false; }, 6000);
      } catch { /* a newer run took over */ }
    };

    if (reduce) {
      steps.filter((s) => s.line).forEach((s) => {
        const el = document.createElement("span");
        el.className = "bd-line";
        el.innerHTML = highlighted(s.line);
        code.append(el);
      });
      $$(".p", card).forEach((p) => p.classList.add("in"));
      card.classList.add("styled");
      status.textContent = "✓ Shipped";
      log.innerHTML = '<span class="ok">Shipped quietly.</span>';
      demo.classList.add("shipped");
      replay.hidden = true;
      return;
    }
    replay.addEventListener("click", play);
    // Inside the home runway, the flythrough says when its floor is in view.
    demo.addEventListener("ss:show", () => { visible = true; if (!started) { started = true; play(); } });
    demo.addEventListener("ss:hide", () => { visible = false; });
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !started) { started = true; play(); }
    }, { threshold: 0.35 }).observe(demo);
  })();

  /* ---------- 3D tilt on cards ---------- */
  const TILT = ".product, .value, .group, .feature, .extra, .style-card";
  if (fine && !reduce) {
    $$(TILT).forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add("tilting");
        card.style.transform = `perspective(1000px) rotateX(${-y * 7}deg) rotateY(${x * 9}deg) translateY(-4px)`;
        card.style.setProperty("--px", `${x * 14}px`);
        card.style.setProperty("--py", `${y * 14}px`);
      });
      card.addEventListener("pointerleave", () => {
        card.classList.remove("tilting");
        card.style.transform = "";
        card.style.setProperty("--px", "0px");
        card.style.setProperty("--py", "0px");
      });
    });
  }

  // Touch screens: cards swing gently in 3D as they scroll past
  if (!fine && !reduce) {
    const cards = $$(TILT);
    let ticking = false;
    const swing = () => {
      ticking = false;
      const mid = innerHeight / 2;
      cards.forEach((card) => {
        if (card.classList.contains("reveal") && !card.classList.contains("in")) return;
        const r = card.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const k = clamp((r.top + r.height / 2 - mid) / innerHeight, -1, 1);
        card.style.transform = `perspective(900px) rotateX(${k * -10}deg) scale(${1 - Math.abs(k) * 0.05})`;
      });
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(swing); } }, { passive: true });
    setTimeout(swing, 1200);
  }

  /* Tap ripple on touch screens */
  if (!fine && !reduce) {
    addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      const r = document.createElement("span");
      r.className = "tap-ripple";
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      document.body.appendChild(r);
      r.addEventListener("animationend", () => r.remove());
    }, { passive: true });
  }

  /* Whole product card is clickable */
  $$(".product").forEach((card) => {
    const link = $("a[href]", card);
    if (!link) return;
    card.classList.add("clickable");
    card.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      location.href = link.href;
    });
  });

  /* ---------- Marquee that reacts to scroll speed ---------- */
  (() => {
    const track = $(".marquee-track");
    if (!track || reduce) return;
    track.style.animation = "none";
    let x = 0, last = scrollY, vel = 0, dir = 1, visible = true;
    onScreen(track, (v) => (visible = v));
    const loop = () => {
      requestAnimationFrame(loop);
      const dy = scrollY - last;
      last = scrollY;
      vel += (dy - vel) * 0.12;
      if (Math.abs(vel) > 0.6) dir = vel > 0 ? 1 : -1;
      if (!visible) return;
      const half = track.scrollWidth / 2 || 1;
      x -= (0.7 + Math.min(Math.abs(vel) * 0.6, 28)) * dir;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0) skewX(${clamp(-vel * 0.5, -12, 12)}deg)`;
    };
    loop();
  })();

  /* ---------- Custom cursor ring ---------- */
  if (fine && !reduce) {
    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    ring.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    ring.appendChild(label);
    document.body.appendChild(ring);
    let x = -100, y = -100, cx = x, cy = y;
    addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      const t = e.target;
      const typing = t.closest("input, textarea, select");
      const product = t.closest(".product");
      const link = t.closest("a, button, summary, .chip, .choice");
      ring.classList.toggle("hide", !!typing);
      ring.classList.toggle("view", !!product && !link);
      ring.classList.toggle("hover", !!link);
      label.textContent = product && !link ? "Explore" : "";
    }, { passive: true });
    document.addEventListener("pointerleave", () => ring.classList.add("hide"));
    document.addEventListener("pointerenter", () => ring.classList.remove("hide"));
    addEventListener("pointerdown", () => ring.classList.add("down"));
    addEventListener("pointerup", () => ring.classList.remove("down"));
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      ring.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Footer wordmark reacts to the cursor ---------- */
  (() => {
    const fw = $(".footer-word");
    if (!fw || reduce) return;
    const letters = [...fw.textContent];
    fw.textContent = "";
    fw.classList.add("split");
    const spans = letters.map((c) => {
      const s = document.createElement("span");
      s.textContent = c;
      fw.appendChild(s);
      return s;
    });
    let visible = false, raf = 0, waved = false;
    const wave = () => spans.forEach((s, i) => {
      s.classList.remove("wave"); void s.offsetWidth;
      s.style.animationDelay = `${i * 60}ms`;
      s.classList.add("wave");
    });
    onScreen(fw, (v) => { visible = v; if (v && !waved) { waved = true; wave(); } });
    fw.addEventListener("click", wave);
    if (!fine) return;
    addEventListener("pointermove", (e) => {
      if (!visible || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        spans.forEach((s) => {
          const r = s.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          s.style.setProperty("--k", Math.max(0, 1 - d / 260).toFixed(3));
        });
      });
    }, { passive: true });
  })();
});
