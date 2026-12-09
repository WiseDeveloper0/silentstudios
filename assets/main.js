/* ==========================================================
   SilentStudios — interactions
   ========================================================== */

/* ---------------------------------------------------------
   CONFIG — connect your forms here.
   Create a free form at https://formspree.io (or any service
   that accepts JSON POSTs) and paste the endpoint URLs below.
   Until then the forms run in "demo mode": submissions are
   only saved in the visitor's own browser, not sent to you.
   --------------------------------------------------------- */
window.SS_BUILD = "contact-formsubmit-v2";
const SITE_CONFIG = {
  // Prefer setting these in the /admin editor (Site settings). Values here are a fallback.
  waitlistEndpoint: "", // e.g. "https://formspree.io/f/xxxxxxx"
  contactEndpoint: "",  // optional; when empty, contact messages go to contactEmail via FormSubmit
  contactEmail: "support@silentstudios.online",
  referralEndpoint: "", // EpistleChat Worker, e.g. "https://…workers.dev/v1/waitlist"
};

(window.SS_CONTENT_READY || Promise.resolve()).then(() => {
if (window.SS_SITE) {
  SITE_CONFIG.waitlistEndpoint = window.SS_SITE.waitlist_endpoint || SITE_CONFIG.waitlistEndpoint;
  SITE_CONFIG.contactEndpoint = window.SS_SITE.contact_endpoint || SITE_CONFIG.contactEndpoint;
  SITE_CONFIG.contactEmail = window.SS_SITE.contact_email || SITE_CONFIG.contactEmail;
  SITE_CONFIG.referralEndpoint = window.SS_SITE.referral_endpoint || SITE_CONFIG.referralEndpoint;
}
// No custom contact endpoint? Deliver messages straight to the contact inbox via FormSubmit.
if (!SITE_CONFIG.contactEndpoint && SITE_CONFIG.contactEmail) {
  SITE_CONFIG.contactEndpoint = `https://formsubmit.co/ajax/${encodeURIComponent(SITE_CONFIG.contactEmail)}`;
}
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Header: scrolled state + mobile menu ---------- */
(() => {
  const header = $(".site-header");
  if (!header) return;
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toggle = $(".menu-toggle");
  toggle?.addEventListener("click", () => {
    const open = document.body.classList.toggle("menu-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$(".nav-links a").forEach((a) =>
    a.addEventListener("click", () => {
      document.body.classList.remove("menu-open");
      toggle?.setAttribute("aria-expanded", "false");
    })
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) toggle?.click();
  });
})();

/* ---------- Statement: words light up as you scroll ---------- */
(() => {
  const el = $(".statement p");
  if (!el) return;
  // Wrap words, preserving accent spans
  const wrap = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement("span");
          s.className = "word" + (node.dataset?.accent ? ` ${node.dataset.accent}` : "");
          s.textContent = part;
          frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrap(n);
    });
  };
  wrap(el);
  const words = $$(".word", el);
  if (reduceMotion) { words.forEach((w) => w.classList.add("lit")); return; }
  const onScroll = () => {
    const r = el.getBoundingClientRect();
    const start = innerHeight * 0.85, end = innerHeight * 0.3;
    const p = Math.min(Math.max((start - r.top) / (start - end + r.height * 0.6), 0), 1);
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < n));
  };
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
})();

/* ---------- "Join the waitlist" links on the EpistleChat page focus the field ---------- */
(() => {
  const input = $("#wl-email");
  if (!input) return;
  $$('a[href="#join"], a[href="epistlechat.html#join"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      if (!$("#join")) return;
      e.preventDefault();
      $("#join").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      setTimeout(() => input.focus({ preventScroll: true }), reduceMotion ? 0 : 600);
    })
  );
})();

/* ---------- Form helpers ---------- */
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

async function submitTo(endpoint, data, storageKey, { allowDemo = true } = {}) {
  if (!endpoint && !allowDemo) throw new Error("No form endpoint configured");
  if (!endpoint) {
    // Demo mode: keep locally so nothing is lost while testing.
    try {
      const list = JSON.parse(localStorage.getItem(storageKey) || "[]");
      list.push({ ...data, at: new Date().toISOString() });
      localStorage.setItem(storageKey, JSON.stringify(list));
    } catch (_) { /* storage blocked */ }
    console.warn(`[SilentStudios] No endpoint set for ${storageKey}; saved locally only. See SITE_CONFIG in assets/main.js.`);
    await new Promise((r) => setTimeout(r, 600));
    return true;
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  const json = await res.json().catch(() => ({}));
  if (json.success === false || json.success === "false") throw new Error(json.message || "Not delivered");
  return true;
}

/* ---------- Contact form ---------- */
(() => {
  const form = $("#contact-form");
  if (!form) return;
  const status = $(".form-status", form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.name?.trim() || !isEmail(data.email || "") || !data.message?.trim()) {
      status.className = "form-status err";
      status.textContent = "Please add your name, a valid email and a message.";
      return;
    }
    const btn = $("button[type=submit]", form);
    btn.disabled = true;
    btn.firstChild.textContent = "Sending… ";
    try {
      await submitTo(
        SITE_CONFIG.contactEndpoint,
        { ...data, _subject: `Silent Studios Entertainment website: ${data.topic || "General"} from ${data.name.trim()}`, _replyto: data.email, _template: "table" },
        "ss_contact",
        { allowDemo: false }
      );
      form.reset();
      status.className = "form-status ok";
      status.textContent = "Thanks — we'll get back to you within two working days.";
    } catch (err) {
      status.className = "form-status err";
      status.innerHTML = "";
      // Surface FormSubmit's own explanation (e.g. "This form needs Activation…")
      if (/activat/i.test(err.message)) status.append(err.message + " ");
      status.append("Something went wrong. Please email us at ");
      const a = document.createElement("a");
      a.href = `mailto:${SITE_CONFIG.contactEmail}`;
      a.textContent = SITE_CONFIG.contactEmail;
      a.style.textDecoration = "underline";
      status.append(a, ".");
    } finally {
      btn.disabled = false;
      btn.firstChild.textContent = "Send message ";
    }
  });
})();

/* ---------- Waitlist: one email field, one button ---------- */
(() => {
  const root = $("[data-waitlist]");
  if (!root) return;
  const form = $("#wl-form", root);
  const done = $("#wl-done", root);
  const emailInput = $("#wl-email", root);
  const err = $("#wl-error", root);
  const submit = $("#wl-submit", root);
  const label = submit.innerHTML;

  // Who sent them here? ?ref=<code> comes from a waitlist friend, ?invite=<username> from the app.
  const params = new URLSearchParams(location.search);
  const store = (k, v) => { try { v ? localStorage.setItem(k, v) : 0; return localStorage.getItem(k) || ""; } catch (_) { return v || ""; } };
  const ref = store("ss_wl_ref", /^[a-z0-9]{8}$/.test(params.get("ref") || "") ? params.get("ref") : "");
  const invitedBy = store("ss_wl_invite", (params.get("invite") || "").replace(/[^A-Za-z0-9_.]/g, "").slice(0, 30));
  const invited = $("#wl-invited", root);
  if (invited && (invitedBy || ref)) {
    invited.textContent = invitedBy ? `@${invitedBy} saved you a seat.` : "A friend saved you a seat.";
    invited.hidden = false;
  }

  if (!SITE_CONFIG.waitlistEndpoint) {
    const note = $("#wl-demo", root);
    if (note) note.hidden = false;
  }

  // "N people are already waiting": the Worker's running total (no names or emails, just a number),
  // plus anyone who joined before the counter existed. Hidden until it reaches the minimum.
  const social = $("#wl-social", root);
  const totalEl = $("#wl-total", root);
  const totalLabel = $("#wl-total-label", root);
  const minimum = Math.max(0, Number(window.SS_SITE?.waitlist_count_min ?? 10));
  let shownTotal = 0;
  const showTotal = (n) => {
    if (!social || !Number.isFinite(n) || n < Math.max(minimum, 1)) return;
    social.hidden = false;
    totalLabel.textContent = n === 1 ? "person is already waiting" : "people are already waiting";
    const from = shownTotal, start = performance.now(), ms = reduceMotion ? 0 : 1200;
    shownTotal = n;
    const tick = (now) => {
      const t = ms ? Math.min(1, (now - start) / ms) : 1;
      totalEl.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - t, 3))).toLocaleString();
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const totalBase = SITE_CONFIG.referralEndpoint.replace(/\/+$/, "");
  if (totalBase && social) {
    fetch(`${totalBase}/total`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && showTotal((Number(d.total) || 0) + waitlistOffset()))
      .catch(() => {});
  }
  // After joining, the count includes them.
  root.addEventListener("ss:waitlist-joined", (e) => showTotal(e.detail.total));

  emailInput.addEventListener("input", () => { err.textContent = ""; emailInput.removeAttribute("aria-invalid"); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!isEmail(email)) {
      err.textContent = email ? "That email doesn't look quite right. Check for a typo?" : "Add your email so we can tell you when it's ready.";
      emailInput.setAttribute("aria-invalid", "true");
      emailInput.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = "Saving your seat…";
    try {
      const code = await referralCode(email);
      await submitTo(
        SITE_CONFIG.waitlistEndpoint,
        {
          email, device: "ios", app: "EpistleChat",
          referral_code: code, referred_by: ref || undefined, invited_by: invitedBy || undefined,
          _subject: "EpistleChat waitlist signup (iOS)",
        },
        "ss_waitlist"
      );
      $("#wl-done-email", root).textContent = email;
      form.hidden = true;
      done.hidden = false;
      showReferral(root, code, ref);
      $("h2", done)?.focus();
      confetti();
    } catch (_) {
      submit.disabled = false;
      submit.innerHTML = label;
      err.innerHTML = "";
      err.append("We couldn't save your seat just now. Try again in a moment, or email ");
      const a = document.createElement("a");
      a.href = `mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent("EpistleChat waitlist")}`;
      a.textContent = SITE_CONFIG.contactEmail;
      err.append(a, " and we'll add you by hand.");
    }
  });
})();

/** Sign-ups from before the live counter existed (set in the site editor). */
const waitlistOffset = () => Math.max(0, Math.floor(Number(window.SS_SITE?.waitlist_count_offset) || 0));

/* ---------- Waitlist referrals: link, friend counter, share card ---------- */
const REFERRAL_GOAL = 3;
const referralLink = (code) => `https://silentstudios.online/epistlechat?ref=${code}`;

// Same email always gets the same 8-character code, so re-joining shows the same link.
async function referralCode(email) {
  const input = `epistlechat:${email.trim().toLowerCase()}`;
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return [...new Uint8Array(digest)].slice(0, 4).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (_) {
    // crypto.subtle needs HTTPS; plain-http previews fall back to FNV-1a.
    let h = 0x811c9dc5;
    for (const ch of input) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(16).padStart(8, "0");
  }
}

function showReferral(root, code, ref) {
  const url = referralLink(code);
  const shareText = "I just saved my seat for EpistleChat: private chats and beautiful letters. Join me on the waitlist:";
  const note = $("#wl-share-note", root);
  const say = (msg) => { if (note) note.textContent = msg; };
  $("#wl-ref-url", root).value = url;

  const copy = $("#wl-ref-copy", root);
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch (_) { const i = $("#wl-ref-url", root); i.select(); document.execCommand("copy"); }
    copy.textContent = "Copied!";
    setTimeout(() => { copy.textContent = "Copy"; }, 1600);
  };

  const open = (href) => window.open(href, "_blank", "noopener");
  $$("[data-share]", root).forEach((b) => (b.onclick = async () => {
    const kind = b.dataset.share;
    if (kind === "x") return open(`https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`);
    if (kind === "whatsapp") return open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`);
    if (kind === "imessage") { location.href = `sms:?&body=${encodeURIComponent(`${shareText} ${url}`)}`; return; }

    // Instagram Stories: hand the 9:16 card to the share sheet; otherwise download it.
    const blob = await shareCard(code);
    if (!blob) return say("Couldn't draw the card in this browser. Copy the link instead.");
    const file = new File([blob], "epistlechat-invite.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${shareText} ${url}` }); say("Pick Instagram → Story, then add a link sticker with your link."); }
      catch (_) { /* dismissed */ }
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say("Card saved! Post it to your Instagram Story and add a link sticker with your link.");
  }));

  // Friend counter (only when the referral Worker is connected).
  const endpoint = SITE_CONFIG.referralEndpoint.replace(/\/+$/, "");
  if (!endpoint) return;
  const meter = $("#wl-ref-meter", root);
  const render = (count) => {
    meter.hidden = false;
    $$(".wl-ref-dots i", meter).forEach((d, i) => d.classList.toggle("on", i < count));
    $("#wl-ref-count", meter).textContent = count >= REFERRAL_GOAL
      ? "Bouquet unlocked. You're skipping the line!"
      : `${count} of ${REFERRAL_GOAL} friends joined`;
  };
  const refresh = () => fetch(`${endpoint}/referral/${code}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d && render(Math.min(Number(d.count) || 0, REFERRAL_GOAL)))
    .catch(() => {});
  fetch(`${endpoint}/referral`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, ref: ref || undefined }),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      // Only new sign-ups get a number (re-joining with the same email keeps quiet).
      if (!d?.new || !Number(d.position)) return;
      const place = Number(d.position) + waitlistOffset();
      const pos = $("#wl-position", root);
      if (pos) { pos.textContent = `You're #${place.toLocaleString()} in line.`; pos.hidden = false; }
      root.dispatchEvent(new CustomEvent("ss:waitlist-joined", { detail: { total: place } }));
    })
    .catch(() => {})
    .finally(refresh);
  // Re-check when they come back from sharing.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
}

// 1080×1920 Instagram-Story card: a wax-sealed envelope under the indigo lamp, and the invite link.
function shareCard(code) {
  const W = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  const serif = '"Bodoni Moda", "Didot", Georgia, serif';
  const sans = '"Hanken Grotesk", -apple-system, system-ui, sans-serif';

  ctx.fillStyle = "#07060d"; ctx.fillRect(0, 0, W, H);
  // Pigeonholes
  const cw = 150, ch = 105, gap = 10;
  for (let y = gap; y < H; y += ch + gap) {
    for (let x = gap - 40; x < W; x += cw + gap) {
      const g = ctx.createLinearGradient(0, y, 0, y + ch);
      g.addColorStop(0, "#030208"); g.addColorStop(1, "#14111f");
      ctx.fillStyle = g; ctx.fillRect(x, y, cw, ch);
    }
  }
  // The lamp
  const glow = ctx.createRadialGradient(W / 2, 780, 40, W / 2, 780, 820);
  glow.addColorStop(0, "rgba(110,102,255,0.55)"); glow.addColorStop(1, "rgba(110,102,255,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  const shade = ctx.createLinearGradient(0, 1050, 0, H);
  shade.addColorStop(0, "rgba(7,6,13,0)"); shade.addColorStop(0.35, "rgba(7,6,13,0.92)"); shade.addColorStop(1, "#07060d");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(239,230,214,0.78)";
  ctx.font = `600 34px ${sans}`;
  ctx.fillText("E P I S T L E C H A T", W / 2, 300);

  // Envelope
  ctx.save();
  ctx.translate(W / 2, 800);
  ctx.rotate(-0.04);
  const ew = 700, eh = 470;
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 70; ctx.shadowOffsetY = 30;
  ctx.fillStyle = "#f1e8d7";
  roundRect(ctx, -ew / 2, -eh / 2, ew, eh, 10); ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#e0d5bf";
  ctx.beginPath(); ctx.moveTo(-ew / 2, -eh / 2); ctx.lineTo(ew / 2, -eh / 2); ctx.lineTo(0, 50); ctx.closePath(); ctx.fill();
  // Wax seal
  const seal = ctx.createRadialGradient(-20, 30, 8, 0, 50, 92);
  seal.addColorStop(0, "#7f78ff"); seal.addColorStop(0.6, "#3d33c9"); seal.addColorStop(1, "#241c86");
  ctx.fillStyle = seal;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = 84 + (i % 2 ? 5 : -2);
    ctx.lineTo(Math.cos(a) * r, 50 + Math.sin(a) * r);
  }
  ctx.fill();
  ctx.fillStyle = "rgba(236,234,255,0.92)";
  ctx.font = `italic 600 64px ${serif}`;
  ctx.fillText("E", 0, 72);
  ctx.restore();

  ctx.fillStyle = "#efe6d6";
  ctx.font = `500 96px ${serif}`;
  ctx.fillText("I saved my seat.", W / 2, 1260);
  ctx.font = `italic 400 52px ${serif}`;
  ctx.fillStyle = "#aaa5ff";
  ctx.fillText("Private chats. Beautiful letters.", W / 2, 1340);

  ctx.font = `500 40px ${sans}`;
  ctx.fillStyle = "rgba(239,230,214,0.74)";
  ctx.fillText("Join me on the waitlist", W / 2, 1470);

  // Link pill
  const link = referralLink(code).replace("https://", "");
  ctx.font = `600 36px ${sans}`;
  const pw = Math.min(W - 120, ctx.measureText(link).width + 90);
  ctx.fillStyle = "#efe6d6";
  roundRect(ctx, (W - pw) / 2, 1520, pw, 96, 48); ctx.fill();
  ctx.fillStyle = "#07060d";
  ctx.fillText(link, W / 2, 1581, W - 160);

  return new Promise((res) => c.toBlob(res, "image/png"));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------- Confetti (tiny, dependency-free) ---------- */
function confetti() {
  if (reduceMotion) return;
  const c = document.createElement("canvas");
  c.className = "confetti";
  document.body.appendChild(c);
  const ctx = c.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ["#efe6d6", "#aaa5ff", "#6e66ff", "#3d33c9", "#ffffff"];
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2, y: innerHeight * 0.45,
    vx: (Math.random() - 0.5) * 16, vy: Math.random() * -16 - 4,
    s: Math.random() * 6 + 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  const tick = (t) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach((p) => {
      p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    });
    if (t - t0 < 2800) requestAnimationFrame(tick); else c.remove();
  };
  requestAnimationFrame(tick);
}

/* ---------- Support: search + filter (Airbnb-inspired) ---------- */
(() => {
  const root = $("#support");
  if (!root) return;
  const input = $("#faq-search", root);
  const chips = $$(".chip", root);
  const items = $$(".faq-item", root);
  const empty = $(".empty", root);
  const count = $(".result-count", root);
  let filter = "all";

  items.forEach((it) => {
    const q = $("summary .q", it), a = $(".answer", it);
    it._q = q.textContent; it._a = a.innerHTML;
  });
  chips.forEach((chip) => {
    const f = chip.dataset.filter;
    const n = f === "all" ? items.length : items.filter((i) => i.dataset.cat === f).length;
    const span = $(".count", chip);
    if (span) span.textContent = n;
  });

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const highlight = (text, term) =>
    term ? text.replace(new RegExp(`(${esc(term)})`, "gi"), "<mark>$1</mark>") : text;

  const apply = () => {
    const term = input.value.trim();
    const lower = term.toLowerCase();
    let shown = 0;
    items.forEach((it) => {
      const plainA = it._a.replace(/<[^>]+>/g, "");
      const matchCat = filter === "all" || it.dataset.cat === filter;
      const matchText = !lower || it._q.toLowerCase().includes(lower) || plainA.toLowerCase().includes(lower);
      const show = matchCat && matchText;
      it.hidden = !show;
      $("summary .q", it).innerHTML = highlight(it._q.replace(/</g, "&lt;"), term);
      $(".answer", it).innerHTML = term ? highlight(plainA.replace(/</g, "&lt;"), term) : it._a;
      if (show) shown++;
      if (show && lower && !it.open && plainA.toLowerCase().includes(lower)) it.open = true;
    });
    empty.hidden = shown !== 0;
    count.textContent = `${shown} ${shown === 1 ? "article" : "articles"}`;
  };

  input.addEventListener("input", apply);
  $("#faq-form", root).addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  chips.forEach((chip) =>
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", "false"));
      chip.setAttribute("aria-pressed", "true");
      filter = chip.dataset.filter;
      apply();
    })
  );
  // "/" focuses search
  addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== input && !/input|textarea/i.test(document.activeElement.tagName)) {
      e.preventDefault(); input.focus();
    }
  });
  apply();
})();

/* ---------- Footer year ---------- */
$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
});
