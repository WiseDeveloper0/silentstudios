/* ==========================================================
   EpistleChat page — interactive effects
   Message-effects playground, long-press peek and the Nearby
   mesh simulator. Works with mouse and touch.
   ========================================================== */

(window.SS_CONTENT_READY || Promise.resolve()).then(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  /* One tab stop per group: arrow keys (and Home/End) move between items, Tab moves on to the next thing.
     Returns sync(), to call again after the group's items change. */
  const roving = (root, items) => {
    const sync = (active) => {
      const all = items();
      active = active || all.find((el) => el === document.activeElement) || all.find((el) => el.tabIndex === 0 && el.dataset.rove) || all[0];
      all.forEach((el) => { el.tabIndex = el === active ? 0 : -1; el.dataset.rove = "1"; });
    };
    root.addEventListener("focusin", (e) => { if (items().includes(e.target)) sync(e.target); });
    root.addEventListener("keydown", (e) => {
      const all = items(), i = all.indexOf(document.activeElement);
      if (i < 0) return;
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = all[(to + all.length) % all.length];
      sync(next);
      next.focus();
    });
    sync();
    return sync;
  };

  // Keep the real tab bar in each capture. The hit areas match MainTabBar's three equal slots.
  const hero = $(".hero-stage .app-preview");
  const controls = $(".preview-tabs", hero);
  const initPreview = (screen, start, onChange) => {
    const tabs = screen === hero ? controls : controls.cloneNode(true);
    if (screen !== hero) {
      for (const img of $$("img[data-screen]", hero)) {
        if (img.dataset.screen !== start) screen.append(img.cloneNode());
      }
      tabs.setAttribute("aria-labelledby", "chat-intro");
      screen.append(tabs);
    }
    const pages = $$("[data-screen]", screen);
    const buttons = $$("button", tabs);
    const select = (key) => {
      pages.forEach(page => { page.hidden = page.dataset.screen !== key; });
      buttons.forEach(b => {
        const active = b.dataset.show === key;
        b.setAttribute("aria-pressed", String(active));
        b.tabIndex = active ? 0 : -1;
      });
      onChange(key);
    };
    buttons.forEach(b => b.addEventListener("click", () => select(b.dataset.show)));
    roving(tabs, () => buttons);
    tabs.hidden = false;
    select(start);
    return select;
  };
  const selectHero = initPreview(hero, "letters", key => {
    $(".hero-stage").classList.toggle("show-mail", key === "letters");
  });
  $(".preview-hint").hidden = false;
  $(".replay").addEventListener("click", () => selectHero("letters"));

  /* ---------- Letters: pick a delivery style and watch the letter arrive in it ----------
     The art is the app's own letter templates; each style has its own short arrival. */
  (() => {
    const screen = $(".arrive-screen");
    const rack = $(".rack");
    if (!screen || !rack) return;
    const bg = $(".arrive-bg", screen), letter = $(".arrive-letter", screen);
    const KEYS = { "letter": "letter", "museum": "museum", "royal scroll": "royalScroll", "time capsule": "timeCapsule", "message in a bottle": "bottle", "paper plane": "paperPlane", "mixtape": "mixtape" };
    const src = (key, part = "") => {
      if (key === "mixtape" && part) key = "letter";
      return `assets/epistle/arrivals/${key}${part}.jpg`;
    };

    // Each style in the list becomes a button (the list itself may come from the site editor).
    const picks = [];
    $$(".rack-slot", rack).forEach((li) => {
      const name = $("b", li)?.textContent.trim() || "";
      const key = KEYS[name.toLowerCase()];
      if (!key) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rack-pick";
      btn.dataset.key = key;
      btn.dataset.name = name;
      btn.setAttribute("aria-pressed", "false");
      btn.append(...li.childNodes);
      li.append(btn);
      picks.push(btn);
    });
    if (!picks.length) return;
    rack.classList.add("is-live");

    let current = null;
    const play = (btn, { animate = true } = {}) => {
      const key = btn.dataset.key;
      picks.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      const show = () => {
        letter.alt = `A letter as it arrives in the ${btn.dataset.name} style in EpistleChat.`;
        screen.dataset.arrive = key;
        screen.classList.remove("go");
        if (animate && !reduce) { void screen.offsetWidth; screen.classList.add("go"); }
      };
      if (current === key) { show(); return; }
      current = key;
      // Swap both images once they've loaded, so the arrival never plays over a half-drawn picture.
      const nextBg = new Image(), nextLetter = new Image();
      nextBg.src = src(key, "-bg"); nextLetter.src = src(key);
      Promise.all([nextBg, nextLetter].map((im) => im.decode().catch(() => {}))).then(() => {
        if (current !== key) return;
        bg.src = nextBg.src; letter.src = nextLetter.src;
        show();
      });
    };
    picks.forEach((btn) => btn.addEventListener("click", () => play(btn)));
    roving(rack, () => picks);
    play(picks[0], { animate: false });

    // First time the phone is properly in view, the default letter arrives on its own; then the rest are fetched.
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        play(picks.find((b) => b.dataset.key === current) || picks[0]);
        picks.forEach((b) => { new Image().src = src(b.dataset.key); new Image().src = src(b.dataset.key, "-bg"); });
      }, { threshold: 0.55 });
      io.observe(screen);
    }
  })();

  /* The six effect tiles are one stop on the way through the page */
  const fxTiles = $(".pg-effects");
  if (fxTiles) roving(fxTiles, () => $$(".pg-tile", fxTiles));

  /* Emoji / shape burst inside a container (container must be position:relative) */
  function burst(container, { x, y, items = ["✨"], count = 14, spread = 140, up = 0, gravity = true, size = [14, 24], life = 1100 } = {}) {
    if (reduce) return;
    const r = container.getBoundingClientRect();
    const ox = x ?? r.width / 2, oy = y ?? r.height / 2;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "fx-bit";
      const item = pick(items);
      if (item.startsWith("#")) {
        s.classList.add("chip");
        s.style.background = item;
      } else {
        s.textContent = item;
      }
      const ang = rand(0, Math.PI * 2);
      const dist = rand(spread * 0.35, spread);
      s.style.left = `${ox}px`;
      s.style.top = `${oy}px`;
      s.style.fontSize = `${rand(size[0], size[1])}px`;
      s.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      s.style.setProperty("--dy", `${Math.sin(ang) * dist * 0.7 - up}px`);
      s.style.setProperty("--fall", gravity ? `${rand(40, 120)}px` : "0px");
      s.style.setProperty("--rot", `${rand(-260, 260)}deg`);
      s.style.animationDuration = `${rand(life * 0.7, life * 1.2)}ms`;
      container.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
  }

  /* ---------- Message effects playground ----------
     A direct port of EpistleChat/Chat/MessageEffects.swift: the same tile art, bubble styles,
     invisible ink, present, and full-screen moments, with the same colors, timings and
     pseudo-random particle layout. Like the app's "Send with Effect" picker, the selected
     effect's screen moment loops while the playground is on screen. */
  (() => {
    const pg = $(".playground");
    if (!pg) return;
    const stage = $(".pg-chat", pg);
    const input = $(".pg-input", pg);
    const hint = $(".pg-hint", pg);
    const slot = $(".pg-me", pg);
    const screen = $(".pg-screen", pg);
    const tiles = $$(".pg-tile", pg);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    // iOS system colors (light mode), as used by SwiftUI's .red, .pink, etc.
    const SYS = { red: "#FF3B30", orange: "#FF9500", yellow: "#FFCC00", green: "#34C759", cyan: "#32ADE6", blue: "#007AFF", purple: "#AF52DE", pink: "#FF2D55", gray: "#8E8E93" };
    const MOMENTS = new Set(["disco", "fire", "ice", "confetti"]);
    const MOMENT_SECONDS = 3.6; // the picker's looping preview length
    const TAU = Math.PI * 2;

    /** Double.pseudoRandom(_:) — deterministic 0..<1 so particles are stable across frames. */
    const pr = (seed, salt) => { const v = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453; return v - Math.floor(v); };
    const rgba = (hex, a) => {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
    };
    /** Color(hue:saturation:brightness:) */
    const hsb = (h, s, v, a) => {
      const f = (n) => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
      return `rgba(${Math.round(f(5) * 255)},${Math.round(f(3) * 255)},${Math.round(f(1) * 255)},${a})`;
    };
    const roundRect = (ctx, x, y, w, h, r) => {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };
    /** Sizes a canvas to its element (in CSS px, times the screen scale) and clears it. */
    const fit = (canvas) => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return { ctx, w, h };
    };
    /** The "snowflake" SF Symbol, drawn as six branched arms filling `size`. */
    const snowflake = (ctx, cx, cy, size, color, angle = 0) => {
      const r = size / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, size * 0.11);
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6, ca = Math.cos(a), sa = Math.sin(a);
        const pt = (d, off) => [ca * d - sa * off, sa * d + ca * off];
        ctx.moveTo(0, 0); ctx.lineTo(...pt(r * 0.95, 0));
        for (const [d, len] of [[0.5, 0.26], [0.75, 0.2]]) {
          ctx.moveTo(...pt(r * d, 0)); ctx.lineTo(...pt(r * (d + len * 0.7), r * len));
          ctx.moveTo(...pt(r * d, 0)); ctx.lineTo(...pt(r * (d + len * 0.7), -r * len));
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    let effect = "disco";
    let parts = {};
    let momentStart = performance.now();
    let sparkle = null; // { start, x, y } for the just-opened present
    let inkTimer = 0;
    let visible = false;
    let raf = 0;
    const messageText = () => input.value.trim() || "Your message";

    /* ----- Bubble styles (EffectBubbleBackground) ----- */

    function drawDisco(t) {
      const { ctx, w, h } = fit(parts.bg);
      ctx.save();
      roundRect(ctx, 0, 0, w, h, 20); ctx.clip();
      const colors = ["#7C3AED", "#DB2777", "#F59E0B", "#10B981", "#3B82F6", "#7C3AED"];
      let g;
      if (ctx.createConicGradient) g = ctx.createConicGradient(((t * 60) * Math.PI) / 180, w / 2, h / 2);
      else g = ctx.createLinearGradient(0, 0, w, 0);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        const x = pr(i, 1) * w, y = pr(i, 2) * h;
        const a = Math.max(0, Math.sin(t * 3 + i * 1.7)), r = 1.5 + 1.5 * a;
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    function drawFire(t) {
      const { ctx, w, h } = fit(parts.bg);
      roundRect(ctx, 0, 0, w, h, 20);
      const g = ctx.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, "#FACC15"); g.addColorStop(0.5, "#F97316"); g.addColorStop(1, "#B91C1C");
      ctx.fillStyle = g; ctx.fill();
      // Flames licking off the top edge (a 20px strip, raised 16px).
      const f = fit(parts.flames), fh = f.h;
      for (let i = 0; i < 9; i++) {
        const x = (f.w * (i + 0.5)) / 9;
        const height = 8 + 10 * Math.abs(Math.sin(t * 5 + i * 2.1));
        const fg = f.ctx.createLinearGradient(x, fh, x, fh - height);
        fg.addColorStop(0, "#B91C1C"); fg.addColorStop(0.5, "#F97316"); fg.addColorStop(1, "#FDE047");
        f.ctx.fillStyle = fg;
        f.ctx.beginPath();
        f.ctx.moveTo(x - 6, fh);
        f.ctx.quadraticCurveTo(x - 7, fh - height * 0.5, x, fh - height);
        f.ctx.quadraticCurveTo(x + 7, fh - height * 0.5, x + 6, fh);
        f.ctx.fill();
      }
      parts.b.style.boxShadow = `0 0 16px ${rgba(SYS.orange, 0.55 + 0.25 * Math.sin(t * 4))}`;
    }

    function drawIce(t) {
      const { ctx, w, h } = fit(parts.bg);
      ctx.save();
      roundRect(ctx, 0, 0, w, h, 20); ctx.clip();
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#E0F2FE"); g.addColorStop(0.5, "#7DD3FC"); g.addColorStop(1, "#38BDF8");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // Frost crystals in the corners + a moving glint.
      snowflake(ctx, 4 + 5, 3 + 5, 10, "rgba(255,255,255,0.8)");
      snowflake(ctx, w - 14 + 4.5, h - 13 + 4.5, 9, "rgba(255,255,255,0.8)");
      const gx = ((t * 60) % (w + 80)) - 40;
      const glint = ctx.createLinearGradient(gx, 0, gx + 18, 0);
      glint.addColorStop(0, "rgba(255,255,255,0)"); glint.addColorStop(0.5, "rgba(255,255,255,0.6)"); glint.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glint; ctx.fillRect(gx, 0, 18, h);
      ctx.restore();
      roundRect(ctx, 0.75, 0.75, w - 1.5, h - 1.5, 19.25);
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.5; ctx.stroke();
    }

    /* ----- Invisible ink ----- */

    function drawInk(t) {
      const { ctx, w, h } = fit(parts.ink);
      roundRect(ctx, 0, 0, w, h, 20);
      ctx.fillStyle = "rgba(79,70,229,0.85)"; // #4F46E5 at 85%
      ctx.fill();
      const count = Math.floor((w * h) / 40);
      for (let i = 0; i < count; i++) {
        const x = (pr(i, 1) * w + Math.sin(t * 1.3 + i) * 3) % w;
        const y = (pr(i, 2) * h + Math.cos(t * 1.1 + i) * 3) % h;
        ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i))})`;
        ctx.beginPath(); ctx.arc(x + 0.8, y + 0.8, 0.8, 0, TAU); ctx.fill();
      }
    }

    function revealInk() {
      if (!parts.b || parts.b.classList.contains("revealed")) return;
      parts.b.classList.add("revealed");
      parts.b.setAttribute("aria-label", messageText());
      hint.textContent = "";
      clearTimeout(inkTimer);
      inkTimer = setTimeout(() => {
        if (!parts.b) return;
        parts.b.classList.remove("revealed");
        parts.b.setAttribute("aria-label", "Hidden message. Tap to reveal");
        hint.textContent = "Tap the message to reveal it";
      }, 5000);
    }

    /* ----- Full-screen moments (ScreenEffectOverlay) ----- */

    function drawMoment(ctx, w, h, t, kind) {
      const duration = MOMENT_SECONDS;
      const fadeIn = Math.min(1, t / 0.3);
      const fadeOut = Math.min(1, Math.max(0, (duration - t) / 0.7));
      const alpha = fadeIn * fadeOut;

      if (kind === "disco") {
        // Party tint that pulses through colors.
        ctx.fillStyle = hsb((t * 0.35) % 1, 0.7, 0.5, 0.22 * alpha);
        ctx.fillRect(0, 0, w, h);
        // Ball drops in from the top and spins.
        const R = 46, drop = Math.min(1, t / 0.8);
        const cx = w / 2, cy = -R + (R + 150) * (1 - Math.pow(1 - drop, 3));
        ctx.strokeStyle = rgba(SYS.gray, alpha); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - R); ctx.stroke();
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
        ctx.fillStyle = "#9CA3AF"; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        const facet = 9, spin = (t * 40) % facet;
        for (let row = 0, y = cy - R; y < cy + R; y += facet, row++) {
          for (let col = 0, x = cx - R - facet + spin; x < cx + R; x += facet, col++) {
            const shimmer = Math.abs(Math.sin(t * 4 + (row * 7 + col * 3)));
            ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.7 * shimmer})`;
            ctx.fillRect(x + 0.8, y + 0.8, facet - 1.6, facet - 1.6);
          }
        }
        ctx.restore();
        // Light spots sweeping around the room.
        const spots = [SYS.pink, SYS.cyan, SYS.yellow, SYS.purple, SYS.green, SYS.orange];
        for (let i = 0; i < 36; i++) {
          const angle = (i / 36) * TAU + t * 0.9;
          const radius = w * (0.3 + pr(i, 1) * 0.6);
          const x = cx + Math.cos(angle) * radius, y = cy + 120 + Math.sin(angle) * radius * 1.4;
          const r = 4 + pr(i, 2) * 6;
          ctx.fillStyle = rgba(spots[i % spots.length], 0.75 * alpha);
          ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        }
      } else if (kind === "fire") {
        // Heat glow rising from the bottom.
        const glow = h * 0.45 * Math.min(1, t / 0.8);
        if (glow > 0) {
          const g = ctx.createLinearGradient(0, h - glow, 0, h);
          g.addColorStop(0, "rgba(249,115,22,0)");
          g.addColorStop(0.5, rgba("#F97316", 0.35 * alpha));
          g.addColorStop(1, rgba("#B91C1C", 0.55 * alpha));
          ctx.fillStyle = g; ctx.fillRect(0, h - glow, w, glow);
        }
        // Embers drifting up.
        for (let i = 0; i < 90; i++) {
          const life = 1.6 + pr(i, 3) * 1.4;
          const local = (t + pr(i, 4) * life) % life;
          const x = pr(i, 1) * w + Math.sin(local * 3 + i) * 22;
          const y = h - (local / life) * h * (0.5 + pr(i, 2) * 0.5);
          const flicker = 0.5 + 0.5 * Math.abs(Math.sin(t * 9 + i));
          const r = 1.5 + pr(i, 5) * 3;
          ctx.fillStyle = rgba(i % 3 === 0 ? "#FDE047" : "#F97316", flicker * (1 - local / life) * alpha);
          ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        }
      } else if (kind === "ice") {
        // Frost creeping in from the edges.
        const frost = 0.6 * Math.min(1, t / 1.0) * fadeOut;
        const edge = w * 0.35;
        let g = ctx.createLinearGradient(0, 0, edge, 0);
        g.addColorStop(0, `rgba(255,255,255,${frost})`); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, edge, h);
        g = ctx.createLinearGradient(w - edge, 0, w, 0);
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,255,255,${frost})`);
        ctx.fillStyle = g; ctx.fillRect(w - edge, 0, edge, h);
        g = ctx.createLinearGradient(0, 0, 0, edge);
        g.addColorStop(0, rgba("#BAE6FD", frost)); g.addColorStop(1, "rgba(186,230,253,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, edge);
        // Snowflakes falling and turning.
        for (let i = 0; i < 45; i++) {
          const local = Math.max(0, t - pr(i, 3) * 1.2);
          const x = pr(i, 1) * w + Math.sin(local * 1.5 + i) * 30;
          const y = -20 + local * (110 + pr(i, 2) * 120);
          const size = 10 + pr(i, 5) * 16;
          snowflake(ctx, x, y, size, `rgba(255,255,255,${alpha * 0.95})`, local * (1 + pr(i, 4)));
        }
      } else if (kind === "confetti") {
        const colors = [SYS.red, SYS.orange, SYS.yellow, SYS.green, SYS.cyan, SYS.blue, SYS.purple, SYS.pink];
        // Rain from the top…
        for (let i = 0; i < 120; i++) {
          const local = Math.max(0, t - pr(i, 3) * 0.9);
          const x = pr(i, 1) * w + Math.sin(local * 3 + i) * 25;
          const y = -20 + local * (170 + pr(i, 2) * 200);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(local * (4 + pr(i, 4) * 6));
          ctx.scale(Math.cos(local * 5 + i), 1); // flutter
          ctx.globalAlpha = fadeOut;
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(-4, -2.5, 8, 5);
          ctx.restore();
        }
        // …plus two cannons from the bottom corners.
        for (let i = 0; i < 60; i++) {
          const fromLeft = i % 2 === 0;
          const angle = (fromLeft ? -1.15 : -1.99) + (pr(i, 6) - 0.5) * 0.5;
          const speed = 520 + pr(i, 7) * 300;
          const x = (fromLeft ? 0 : w) + Math.cos(angle) * speed * t;
          const y = h + Math.sin(angle) * speed * t + 380 * t * t;
          ctx.globalAlpha = fadeOut;
          ctx.fillStyle = colors[(i + 3) % colors.length];
          ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    /** SparkleBurst: 26 dots flying out of a just-opened present for 1.4s. */
    function drawSparkle(ctx, now) {
      const t = (now - sparkle.start) / 1000;
      if (t >= 1.4) { sparkle = null; return; }
      const colors = [SYS.yellow, SYS.pink, SYS.orange, SYS.purple, SYS.cyan];
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * TAU;
        const distance = t * (120 + pr(i, 1) * 80);
        const x = sparkle.x + Math.cos(angle) * distance;
        const y = sparkle.y + Math.sin(angle) * distance + t * t * 60;
        ctx.fillStyle = rgba(colors[i % colors.length], Math.max(0, 1 - t / 1.4));
        ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
      }
    }

    /* ----- Building the bubble / present ----- */

    function bubble(kind) {
      const b = document.createElement("div");
      b.className = `pg-bubble me fx-${kind}`;
      const label = document.createElement("span");
      label.className = "pg-text";
      label.textContent = messageText();
      parts = { b, label };
      if (kind === "disco" || kind === "fire" || kind === "ice") {
        parts.bg = document.createElement("canvas");
        parts.bg.className = "pg-bg";
        b.append(parts.bg);
      }
      if (kind === "fire") {
        parts.flames = document.createElement("canvas");
        parts.flames.className = "pg-flames";
        b.append(parts.flames);
      }
      b.append(label);
      if (kind === "ink") {
        parts.ink = document.createElement("canvas");
        parts.ink.className = "pg-inkfx";
        b.append(parts.ink);
        b.tabIndex = 0;
        b.setAttribute("role", "button");
        b.setAttribute("aria-label", "Hidden message. Tap to reveal");
        b.addEventListener("click", revealInk);
        b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); revealInk(); } });
      }
      return b;
    }

    function present() {
      const gift = document.createElement("div");
      gift.className = "pg-gift";
      gift.tabIndex = 0;
      gift.setAttribute("role", "button");
      gift.setAttribute("aria-label", "Gift message. Tap to open");
      gift.innerHTML =
        '<div class="pg-gift-wiggle"><div class="pg-gift-art">' +
        '<div class="pg-gift-box"></div>' +
        '<div class="pg-gift-lid"><span class="pg-gift-bow l"></span><span class="pg-gift-bow r"></span><div class="pg-gift-cap"></div></div>' +
        "</div></div><small>Tap to open</small>";
      let opening = false;
      const open = () => {
        if (opening) return;
        opening = true;
        const wiggle = $(".pg-gift-wiggle", gift);
        wiggle.animate(
          [{ transform: "rotate(0)" }, { transform: "rotate(-12deg)" }, { transform: "rotate(12deg)" }, { transform: "rotate(-10deg)" }, { transform: "rotate(10deg)" }, { transform: "rotate(0)" }],
          { duration: reduce ? 0 : 400, easing: "ease-in-out" },
        );
        setTimeout(() => gift.classList.add("lid-off"), reduce ? 0 : 420);
        setTimeout(() => {
          const b = bubble("none");
          slot.replaceChildren(b);
          slot.classList.remove("swap"); void slot.offsetWidth; slot.classList.add("swap");
          const r = b.getBoundingClientRect(), sr = stage.getBoundingClientRect();
          if (!reduce) sparkle = { start: performance.now(), x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2 };
          kick();
        }, reduce ? 0 : 720);
      };
      gift.addEventListener("click", open);
      gift.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      parts = {};
      return gift;
    }

    function select(kind) {
      effect = kind;
      clearTimeout(inkTimer);
      sparkle = null;
      momentStart = performance.now();
      tiles.forEach((tile) => tile.setAttribute("aria-pressed", String(tile.dataset.fx === kind)));
      slot.replaceChildren(kind === "present" ? present() : bubble(kind));
      slot.classList.remove("swap"); void slot.offsetWidth; slot.classList.add("swap");
      hint.textContent = kind === "ink" ? "Tap the message to reveal it" : "";
      kick();
    }

    /* ----- One animation loop for everything, only while the playground is on screen ----- */

    function frame(now) {
      raf = 0;
      const t = reduce ? 0 : now / 1000;
      if (effect === "disco" && parts.bg) drawDisco(t);
      if (effect === "fire" && parts.bg) drawFire(t);
      if (effect === "ice" && parts.bg) drawIce(t);
      if (effect === "ink" && parts.ink) drawInk(t);

      const { ctx, w, h } = fit(screen);
      if (!reduce && MOMENTS.has(effect)) {
        let local = (now - momentStart) / 1000;
        if (local >= MOMENT_SECONDS) { momentStart = now; local = 0; } // replay, like the picker
        drawMoment(ctx, w, h, local, effect);
      }
      if (sparkle) drawSparkle(ctx, now);

      // Keep going while something moves; with reduced motion, draw once and stop.
      if (visible && (!reduce || sparkle)) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    input.addEventListener("input", () => { if (parts.label) parts.label.textContent = messageText(); });
    tiles.forEach((tile) => tile.addEventListener("click", () => select(tile.dataset.fx)));

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { momentStart = performance.now(); kick(); }
    }, { threshold: 0.25 }).observe(pg);

    select("disco");
  })();

  /* ---------- Try it: long-press a chat to peek, then pin / archive / delete (ChatArchive.swift) ---------- */
  (() => {
    const mock = $(".am-interactive");
    if (!mock) return;
    const list = $(".am-list", mock);
    const folder = $(".am-folder", mock);
    const folderCount = $(".am-folder-count", mock);
    const panel = $(".am-archived", mock);
    const panelList = $(".am-archived-list", panel);
    const peek = $(".am-peek", mock);
    const card = $(".am-peek-card", peek);
    const menu = $(".am-menu", peek);
    const finger = $(".am-finger", mock);
    const hint = $(".peek-hint");
    const reset = $(".peek-reset");
    initPreview(mock.parentElement, "chat", key => {
      if (hint) hint.hidden = key !== "chat";
      if (key !== "chat") {
        stopDemo();
        cancelPress();
        peek.hidden = true;
        panel.hidden = true;
      }
    });
    const original = list.innerHTML;
    const rove = roving(list, () => $$("li", list));

    // What the peek shows for each chat (the same kind of short lines the app shows).
    const PEEKS = {
      bookclub: { group: true, msgs: [["Leah", "Did everyone finish chapter 11?"], ["Sam", "Almost 😅"], [null, "Yes!! That ending though"], ["Leah", "Chapter 12 tonight?"]] },
      amara: { msgs: [["Amara", "Did my letter arrive?? 💌"], [null, "The bottle one?! I loved it 😭"], ["Amara", "🎤 Voice message (0:12)"], ["Amara", "Friday 8 it is! 🍿"]] },
      trip: { group: true, msgs: [["Noah", "Campsite's booked 🏕️"], [null, "I'm bringing the marshmallows"], ["Priya", "🗳️ Saturday or Sunday?"]] },
      jonah: { msgs: [[null, "Thanks for the letter 💌"], ["Jonah", "Anytime. See you Saturday!"]] },
      mum: { msgs: [[null, "Landed safe ✈️"], ["Mum", "🎤 Voice message (0:12)"]] },
    };
    const ICON = {
      pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 3 3H7l3-3Z"/><path d="M12 16v5"/></svg>',
      archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="4" rx="1"/><path d="M5 8.5v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-10M10 12.5h4"/></svg>',
      unarchive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5M12 15V4M8 8l4-4 4 4"/></svg>',
      trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    };
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

    let openRow = null, demoRunning = false, touched = false;
    const changed = () => { if (reset) reset.hidden = false; };

    /* ----- Peek ----- */
    const open = (row) => {
      const key = row.dataset.chat, data = PEEKS[key];
      if (!data) return;
      openRow = row;
      const av = $(".av", row).cloneNode(true);
      av.classList.remove("halo");
      const name = $("b", row).textContent;
      card.innerHTML = `<div class="am-peek-head">${av.outerHTML}<b>${esc(name)}</b></div><div class="am-peek-msgs">${data.msgs.map(([who, text]) =>
        who ? `<div class="pk them">${data.group ? `<small>${esc(who)}</small>` : ""}<span>${esc(text)}</span></div>`
            : `<div class="pk me"><span>${esc(text)}</span></div>`).join("")}</div>`;
      const inFolder = row.closest(".am-archived-list");
      const pinned = row.classList.contains("pinned");
      menu.innerHTML =
        `<button type="button" role="menuitem" data-act="pin"><span>${pinned ? "Unpin" : "Pin"}</span>${ICON.pin}</button>` +
        `<button type="button" role="menuitem" data-act="${inFolder ? "unarchive" : "archive"}"><span>${inFolder ? "Unarchive" : "Archive"}</span>${inFolder ? ICON.unarchive : ICON.archive}</button>` +
        `<button type="button" role="menuitem" class="sep danger" data-act="delete"><span>Delete Chat</span>${ICON.trash}</button>`;
      peek.hidden = false;
      peek.classList.remove("closing");
      if (!demoRunning) $("button", menu).focus({ preventScroll: true });
    };
    const close = () => new Promise((done) => {
      if (peek.hidden) return done();
      peek.classList.add("closing");
      // Act only once the menu has shrunk back, like the app does.
      setTimeout(() => { peek.hidden = true; peek.classList.remove("closing"); const r = openRow; openRow = null; r?.focus?.({ preventScroll: true }); done(); }, reduce ? 0 : 200);
    });

    /* ----- Actions ----- */
    const fold = (row) => new Promise((done) => {
      if (reduce) { row.remove(); return done(); }
      row.classList.add("leaving");
      row.addEventListener("animationend", () => { row.remove(); done(); }, { once: true });
    });
    const updateFolder = () => {
      const n = panelList.children.length;
      folder.hidden = n === 0;
      folderCount.textContent = n === 1 ? "1 chat" : `${n} chats`;
      if (n === 0 && !panel.hidden) panel.hidden = true;
    };
    const insertInOrder = (row, into) => {
      const order = +row.dataset.order;
      const after = [...into.children].find((r) => !r.classList.contains("pinned") && +r.dataset.order > order);
      into.insertBefore(row, after || null);
    };
    const act = async (what) => {
      const row = openRow;
      await close();
      if (!row) return;
      changed();
      if (what === "pin") {
        row.classList.toggle("pinned");
        if (row.classList.contains("pinned") && row.parentElement === list) list.prepend(row);
        else if (row.parentElement === list) { row.remove(); insertInOrder(row, list); }
        row.classList.remove("arriving"); void row.offsetWidth; row.classList.add("arriving");
      } else if (what === "archive") {
        await fold(row);
        const copy = row.cloneNode(true);
        copy.classList.remove("leaving", "pressing", "pinned");
        insertInOrder(copy, panelList);
        updateFolder();
      } else if (what === "unarchive") {
        await fold(row);
        const copy = row.cloneNode(true);
        copy.classList.remove("leaving", "pressing");
        insertInOrder(copy, list);
        copy.classList.add("arriving");
        updateFolder();
      } else if (what === "delete") {
        await fold(row);
        updateFolder();
      }
      rove();
    };
    menu.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { stopDemo(); act(b.dataset.act); } });
    peek.addEventListener("click", (e) => { if (e.target === peek) close(); });
    mock.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !peek.hidden) { e.preventDefault(); close(); }
    });

    /* ----- Press and hold (also right-click and Enter) ----- */
    let timer = 0, startX = 0, startY = 0, pressed = null;
    const cancelPress = () => { clearTimeout(timer); pressed?.classList.remove("pressing"); pressed = null; };
    mock.addEventListener("pointerdown", (e) => {
      const row = e.target.closest(".am-list li");
      if (!row || e.button > 0) return;
      stopDemo();
      pressed = row; startX = e.clientX; startY = e.clientY;
      row.classList.add("pressing");
      timer = setTimeout(() => { const r = pressed; cancelPress(); if (navigator.vibrate) navigator.vibrate(12); open(r); }, 450);
    });
    mock.addEventListener("pointermove", (e) => { if (pressed && Math.hypot(e.clientX - startX, e.clientY - startY) > 8) cancelPress(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => mock.addEventListener(t, () => {
      if (pressed && hint) { hint.textContent = "✋ Keep holding to peek"; setTimeout(() => (hint.textContent = "✋ Press and hold a chat"), 1600); }
      cancelPress();
    }));
    mock.addEventListener("contextmenu", (e) => { const row = e.target.closest(".am-list li"); if (row) { e.preventDefault(); stopDemo(); cancelPress(); open(row); } });
    mock.addEventListener("keydown", (e) => {
      const row = e.target.closest?.(".am-list li");
      if (row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); stopDemo(); open(row); }
    });

    /* ----- Archived folder ----- */
    folder.addEventListener("click", () => { panel.hidden = false; $(".am-back", panel).focus({ preventScroll: true }); });
    $(".am-back", panel).addEventListener("click", () => { panel.hidden = true; folder.focus({ preventScroll: true }); });

    reset?.addEventListener("click", () => {
      stopDemo();
      peek.hidden = true; panel.hidden = true;
      list.innerHTML = original;
      $$("li", list).forEach((li) => { li.style.opacity = "1"; li.style.transform = "none"; li.style.animation = "none"; });
      panelList.innerHTML = "";
      updateFolder();
      rove();
      reset.hidden = true;
    });

    /* ----- Shows itself once: a ghost finger presses Book Club, peeks, points at Archive ----- */
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const place = (el, dx = 0.35) => {
      const m = mock.getBoundingClientRect(), r = el.getBoundingClientRect(), scale = m.width / mock.offsetWidth || 1;
      finger.style.setProperty("--fx", `${(r.left - m.left + r.width * dx) / scale}px`);
      finger.style.setProperty("--fy", `${(r.top - m.top + r.height / 2) / scale}px`);
    };
    let demoId = 0;
    function stopDemo() {
      touched = true;
      if (!demoRunning) return;
      demoRunning = false; demoId++;
      finger.classList.remove("on", "holding");
      $$(".pressing", mock).forEach((r) => r.classList.remove("pressing"));
      $$(".hint", menu).forEach((b) => b.classList.remove("hint"));
    }
    const demo = async () => {
      const id = ++demoId, alive = () => demoRunning && id === demoId;
      demoRunning = true;
      const row = $('li[data-chat="bookclub"]', list);
      if (!row) return stopDemo();
      await wait(900); if (!alive()) return;
      place(row); finger.classList.add("on");
      await wait(800); if (!alive()) return;
      finger.classList.add("holding"); row.classList.add("pressing");
      await wait(650); if (!alive()) return;
      row.classList.remove("pressing"); finger.classList.remove("holding");
      open(row);
      await wait(1400); if (!alive()) return;
      const archiveBtn = $('[data-act="archive"]', menu);
      if (archiveBtn) { place(archiveBtn, 0.3); archiveBtn.classList.add("hint"); }
      await wait(1800); if (!alive()) return;
      finger.classList.remove("on");
      archiveBtn?.classList.remove("hint");
      await close();
      demoRunning = false;
    };
    if (!reduce) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting || touched) return;
        io.disconnect();
        setTimeout(() => { if (!touched) demo(); }, 1200);
      }, { threshold: 0.6 });
      io.observe(mock);
    }
  })();

  /* ---------- Offline & Nearby: a Bluetooth mesh simulator (MeshService.swift) ----------
     Phones in range link up; a message to #nearby floods out hop by hop (up to 7), and a
     private one is routed along the shortest chain of relays, who pass it on but can't read it. */
  (() => {
    const term = $(".mesh-term");
    if (!term) return;
    const canvas = $(".mesh-canvas", term);
    const ctx = canvas.getContext("2d");
    const logEl = $(".mesh-log", term);
    const stat = $(".mesh-stat", term);
    const youEl = $(".mesh-you b", term);
    const form = $(".mesh-input", term);
    const input = $("input", form);
    const tabRoom = $(".mesh-tab-room", term);
    const tabDm = $(".mesh-tab-dm", term);
    const tip = $(".mesh-tip", term);
    const burn = $(".mesh-burn", term);
    // Drawn in the room's own materials: paper phones, lamp-indigo links and messages; private ones in warm paper.
    const C = { g: "#efe6d6", a: "#aaa5ff", dim: "rgba(239,230,214,0.55)", line: "rgba(170,165,255,0.24)", lock: "#f3e3c3" };
    const TTL = 7, RANGE = 0.27, HOP_MS = reduce ? 0 : 520;

    // Same callsigns as the app: "amber-heron-27".
    const MOODS = ["amber", "quiet", "neon", "hollow", "velvet", "static", "lunar", "cobalt", "ember", "pale", "wild", "silver", "ghost", "cinder", "frost", "copper"];
    const CREATURES = ["heron", "otter", "moth", "lynx", "raven", "koi", "fox", "wren", "gecko", "owl", "hare", "orca", "finch", "newt", "ibis", "capy"];
    const callsign = () => `${pick(MOODS)}-${pick(CREATURES)}-${10 + ((Math.random() * 90) | 0)}`;

    // A crowd spread across a field: you on the left, people out of your range on the right.
    const LAYOUT = [[0.08, 0.52], [0.22, 0.28], [0.25, 0.7], [0.38, 0.47], [0.43, 0.15], [0.5, 0.78], [0.58, 0.4],
                    [0.66, 0.66], [0.72, 0.2], [0.8, 0.48], [0.88, 0.8], [0.93, 0.3], [0.33, 0.9]];
    let nodes = [], links = [], packets = [], pulses = [], relayed = 0, dmTarget = null, busy = false;
    let raf = 0, visible = false, touched = false, hover = -1;

    const build = () => {
      nodes = LAYOUT.map(([x, y], i) => ({ x: x + (Math.random() - 0.5) * 0.04, y: y + (Math.random() - 0.5) * 0.05, name: i ? callsign() : callsign(), me: i === 0 }));
      youEl.textContent = nodes[0].name;
      relink();
      dmTarget = null;
      updateTabs();
      updateStat();
    };
    // Who's in Bluetooth range of whom, measured in on-screen distance so it matches the range ring.
    function relink() {
      links = [];
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, k = h / w;
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++)
          if (Math.hypot(nodes[i].x - nodes[j].x, (nodes[i].y - nodes[j].y) * k) < RANGE) links.push([i, j]);
      if (stat) updateStat();
    }
    const neighbors = (i) => links.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a));
    const bfs = (from) => {
      const depth = { [from]: 0 }, parent = {}, order = [from];
      for (let q = 0; q < order.length; q++) {
        const n = order[q];
        if (depth[n] >= TTL) continue;
        for (const m of neighbors(n)) if (!(m in depth)) { depth[m] = depth[n] + 1; parent[m] = n; order.push(m); }
      }
      return { depth, parent, order };
    };
    const pathTo = (to) => { const { parent } = bfs(0); const p = [to]; while (p[0] !== 0 && parent[p[0]] !== undefined) p.unshift(parent[p[0]]); return p[0] === 0 ? p : null; };
    const updateStat = () => { stat.textContent = `${nodes.length - 1} nearby · ${links.length} links · ${relayed} relayed`; };
    const updateTabs = () => {
      tabRoom.classList.toggle("on", !dmTarget);
      tabDm.hidden = !dmTarget;
      tabDm.classList.toggle("on", !!dmTarget);
      if (dmTarget) tabDm.textContent = `🔒 ${nodes[dmTarget].name}`;
      input.placeholder = dmTarget ? `message ${nodes[dmTarget].name} privately…` : "say hi to everyone nearby…";
      tip.textContent = dmTarget ? "Tap #nearby to talk to everyone" : "Tap someone to message them privately";
    };
    const log = (html) => {
      const line = document.createElement("span");
      line.innerHTML = html + "\n";
      logEl.appendChild(line);
      while (logEl.children.length > 7) logEl.firstChild.remove();
    };
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

    /* ----- Drawing ----- */
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };
    const P = (n, w, h) => [n.x * w, n.y * h];
    const draw = (now) => {
      raf = 0;
      const { w, h } = size();
      ctx.clearRect(0, 0, w, h);
      // faint grid
      ctx.fillStyle = "rgba(239,230,214,0.06)";
      for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 24) ctx.fillRect(x, y, 1, 1);
      // your Bluetooth range
      const [yx, yy] = P(nodes[0], w, h);
      ctx.strokeStyle = "rgba(170,165,255,0.22)"; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(yx, yy, RANGE * w, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      // links
      ctx.lineWidth = 1;
      for (const [a, b] of links) {
        const [ax, ay] = P(nodes[a], w, h), [bx, by] = P(nodes[b], w, h);
        ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
      // packets in flight
      let moving = false;
      packets = packets.filter((p) => {
        const t = HOP_MS ? (now - p.t0) / HOP_MS : 1;
        if (t < 0) { moving = true; return true; }
        if (t >= 1) { p.done?.(); if (!reduce) pulses.push({ n: p.to, t0: now, color: p.color }); return false; }
        moving = true;
        const [ax, ay] = P(nodes[p.from], w, h), [bx, by] = P(nodes[p.to], w, h);
        const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(x, y); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        return true;
      });
      // arrival ripples
      pulses = pulses.filter((r) => {
        const t = (now - r.t0) / 700;
        if (t >= 1) return false;
        moving = true;
        const [x, y] = P(nodes[r.n], w, h);
        ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, 8 + t * 22, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
        return true;
      });
      // phones (on narrow screens only you and whoever you're messaging get a name, so labels don't pile up)
      const narrow = w < 420;
      ctx.font = `500 ${narrow ? 10 : 11}px "Hanken Grotesk", system-ui, sans-serif`; ctx.textAlign = "center";
      nodes.forEach((n, i) => {
        const [x, y] = P(n, w, h), sel = i === dmTarget, hov = i === hover;
        ctx.fillStyle = "#0e0c17"; ctx.strokeStyle = n.me || sel ? C.a : hov ? C.g : C.dim; ctx.lineWidth = n.me || sel ? 1.8 : 1.2;
        ctx.beginPath(); ctx.roundRect(x - 6, y - 10, 12, 20, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = n.me || sel ? C.a : C.dim; ctx.fillRect(x - 3, y + 6, 6, 1.2);
        if (sel) { ctx.strokeStyle = C.lock; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
        ctx.fillStyle = n.me ? C.a : sel ? C.lock : hov ? C.g : C.dim;
        if (narrow && !n.me && !sel && !hov) return;
        const label = n.me ? `you · ${n.name}` : n.name, half = ctx.measureText(label).width / 2 + 4;
        ctx.fillText(label, Math.min(Math.max(x, half), w - half), y + 24);
      });
      if (moving && visible) schedule();
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };

    /* ----- Sending ----- */
    const flood = async (text) => {
      const { depth, parent, order } = bfs(0);
      const now = performance.now();
      let maxD = 0;
      log(`<span class="acc">&lt;${esc(nodes[0].name)}&gt;</span> ${esc(text)}`);
      log(`<span class="dim">signed, so nobody can fake it · sent to #nearby</span>`);
      const relays = new Set();
      order.slice(1).forEach((n) => {
        const d = depth[n]; maxD = Math.max(maxD, d);
        if (parent[n] !== 0) relays.add(parent[n]);
        packets.push({ from: parent[n], to: n, t0: now + (d - 1) * HOP_MS, color: C.a });
      });
      schedule();
      for (let d = 2; d <= maxD; d++) {
        await wait(HOP_MS);
        const by = order.filter((n) => depth[n] === d - 1 && neighbors(n).some((m) => depth[m] === d && parent[m] === n));
        if (by.length) log(`<span class="dim">[hop ${d}/${TTL}] relayed by ${by.map((n) => esc(nodes[n].name)).join(", ")}</span>`);
      }
      await wait(HOP_MS);
      relayed += relays.size;
      updateStat();
      log(`<span class="acc">✓ reached ${order.length - 1} people · ${maxD} hops · no signal used</span>`);
      // Someone far away answers, and the reply hops back.
      const far = order.filter((n) => depth[n] === maxD).pop();
      if (far !== undefined) {
        await wait(reduce ? 0 : 700);
        const path = pathTo(far).slice().reverse();
        const t0 = performance.now();
        path.slice(0, -1).forEach((n, i) => packets.push({ from: n, to: path[i + 1], t0: t0 + i * HOP_MS, color: C.g }));
        schedule();
        await wait(HOP_MS * (path.length - 1));
        log(`<span class="acc">&lt;${esc(nodes[far].name)}&gt;</span> here! by the food trucks 🎪 <span class="dim">(via ${path.length - 1} hops)</span>`);
      }
    };
    const direct = async (text) => {
      const to = dmTarget, path = pathTo(to);
      if (!path) { log(`<span class="bad">! ${esc(nodes[to].name)} is out of reach right now</span>`); return; }
      log(`<span class="lock">🔒 to ${esc(nodes[to].name)}</span> ${esc(text)}`);
      log(`<span class="dim">encrypted so only they can read it</span>`);
      const t0 = performance.now();
      path.slice(0, -1).forEach((n, i) => packets.push({ from: n, to: path[i + 1], t0: t0 + i * HOP_MS, color: C.lock }));
      schedule();
      for (let i = 1; i < path.length - 1; i++) {
        await wait(HOP_MS);
        log(`<span class="dim">[hop ${i + 1}/${TTL}] ${esc(nodes[path[i]].name)} passed it on · can't read it</span>`);
      }
      await wait(HOP_MS);
      relayed += Math.max(0, path.length - 2);
      updateStat();
      log(`<span class="lock">✓ delivered privately · ${path.length - 1} hops</span>`);
    };
    const send = async (raw) => {
      let text = raw.trim();
      if (!text || busy) return;
      // Keyboard shortcut for private messages: "@name message".
      const m = text.match(/^@(\S+)\s+(.+)/);
      if (m) {
        const i = nodes.findIndex((n, k) => k && n.name.startsWith(m[1].toLowerCase()));
        if (i > 0) { dmTarget = i; updateTabs(); text = m[2]; }
      }
      busy = true;
      input.value = "";
      try { await (dmTarget ? direct(text) : flood(text)); } finally { busy = false; }
    };
    // The log only speaks to screen readers once the visitor sends something themselves.
    form.addEventListener("submit", (e) => { e.preventDefault(); logEl.setAttribute("aria-live", "polite"); stopDemo(); send(input.value); });

    /* ----- Picking someone, #nearby, Burn ----- */
    const nodeAt = (e) => {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = -1, bd = 22;
      nodes.forEach((n, i) => { const d = Math.hypot(n.x * r.width - x, n.y * r.height - y); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    canvas.addEventListener("click", (e) => {
      stopDemo();
      const i = nodeAt(e);
      if (i > 0) { dmTarget = dmTarget === i ? null : i; updateTabs(); schedule(); input.focus({ preventScroll: true }); }
    });
    canvas.addEventListener("pointermove", (e) => { const i = nodeAt(e); if (i !== hover) { hover = i; canvas.style.cursor = i > 0 ? "pointer" : "default"; schedule(); } });
    tabRoom.addEventListener("click", () => { stopDemo(); dmTarget = null; updateTabs(); schedule(); });
    burn.addEventListener("click", async () => {
      stopDemo();
      if (busy) return;
      term.classList.remove("burning"); void term.offsetWidth; term.classList.add("burning");
      await wait(reduce ? 0 : 450);
      packets = []; pulses = []; relayed = 0;
      logEl.textContent = "";
      build();
      log(`<span class="bad">! burned. every message erased</span>`);
      log(`<span class="dim">you are now <b>${esc(nodes[0].name)}</b></span>`);
      schedule();
    });

    /* ----- Shows itself once: says hi to everyone, then whispers to someone far away ----- */
    let demoOn = false;
    function stopDemo() { touched = true; demoOn = false; }
    const typeInto = async (text) => {
      for (let i = 1; i <= text.length; i++) { if (!demoOn) return false; input.value = text.slice(0, i); await wait(reduce ? 0 : 45); }
      return demoOn;
    };
    const demo = async () => {
      demoOn = true;
      await wait(600);
      if (!(await typeInto("anyone near the stage?"))) return;
      await wait(250); if (!demoOn) return;
      await send(input.value);
      await wait(1300); if (!demoOn) return;
      dmTarget = nodes.length - 2; updateTabs(); schedule();
      await wait(700); if (!demoOn) return;
      if (!(await typeInto("save me a spot 👋"))) return;
      await wait(250); if (!demoOn) return;
      await send(input.value);
      demoOn = false;
    };

    build();
    log(`<span class="dim">${nodes.length - 1} phones nearby, linked over Bluetooth. No signal needed.</span>`);
    // Reduced motion: one finished exchange, already in the log (hops resolve instantly).
    if (reduce) send("anyone near the stage?");
    new ResizeObserver(() => { if (!busy) relink(); schedule(); }).observe(canvas);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) schedule();
      // With reduced motion it doesn't type by itself; the log already shows what happens.
      if (visible && !touched && !demoOn && !reduce) { touched = true; setTimeout(demo, 800); }
    }, { threshold: 0.5 }).observe(term);
    input.addEventListener("focus", stopDemo);
  })();

});
