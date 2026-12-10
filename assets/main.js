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
  // Real endpoints as the fallback, so a failed content load can't turn signups into browser-only saves.
  waitlistEndpoint: "https://formspree.io/f/xljbweqa",
  contactEndpoint: "",  // optional; when empty, contact messages go to contactEmail via FormSubmit
  contactEmail: "support@silentstudios.online",
  referralEndpoint: "https://epistle-files.epistle-app.workers.dev/v1/waitlist", // EpistleChat Worker
};

(window.SS_CONTENT_READY || Promise.resolve()).then(() => {
if (window.SS_SITE) {
  SITE_CONFIG.waitlistEndpoint = window.SS_SITE.waitlist_endpoint || SITE_CONFIG.waitlistEndpoint;
  SITE_CONFIG.contactEndpoint = window.SS_SITE.contact_endpoint || SITE_CONFIG.contactEndpoint;
  SITE_CONFIG.contactEmail = window.SS_SITE.contact_email || SITE_CONFIG.contactEmail;
  SITE_CONFIG.referralEndpoint = window.SS_SITE.referral_endpoint || SITE_CONFIG.referralEndpoint;
}
// Demo mode (signups kept in this browser only) is opt-in: local previews, or ?demo on any URL.
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || new URLSearchParams(location.search).has("demo")) {
  SITE_CONFIG.waitlistEndpoint = "";
  SITE_CONFIG.referralEndpoint = "";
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

  // The open menu holds the page still and keeps focus inside it; closing hands focus back to the toggle.
  const toggle = $(".menu-toggle");
  const links = $$(".nav-links a");
  const setOpen = (open, { refocus = false } = {}) => {
    document.body.classList.toggle("menu-open", open);
    toggle?.setAttribute("aria-expanded", String(open));
    toggle?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    // The links are only focusable once the menu's visibility has flipped on.
    if (open) setTimeout(() => links[0]?.focus({ preventScroll: true }), 60);
    else if (refocus) toggle?.focus({ preventScroll: true });
  };
  toggle?.addEventListener("click", () => setOpen(!document.body.classList.contains("menu-open"), { refocus: true }));
  links.forEach((a) => a.addEventListener("click", () => setOpen(false)));
  addEventListener("keydown", (e) => {
    if (!document.body.classList.contains("menu-open")) return;
    if (e.key === "Escape") { setOpen(false, { refocus: true }); return; }
    if (e.key !== "Tab") return;
    const ring = [toggle, ...links].filter(Boolean);
    const at = ring.indexOf(document.activeElement);
    if (e.shiftKey && at <= 0) { e.preventDefault(); ring[ring.length - 1].focus(); }
    else if (!e.shiftKey && at === ring.length - 1) { e.preventDefault(); ring[0].focus(); }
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
  // Arriving from another page at #join: the field is ready to type into.
  if (location.hash === "#join") setTimeout(() => { if (!$("#wl-form")?.hidden) input.focus({ preventScroll: true }); }, 400);
})();

/* ---------- The header's "Join the waitlist" steps aside while the hero's own is on screen ---------- */
(() => {
  const join = $("#join") || $(".hero .hero-actions"), cta = $(".nav-cta");
  if (!join || !cta || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e]) => document.documentElement.classList.toggle("join-visible", e.isIntersecting)).observe(join);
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
      status.append("We couldn't send your message. It's still here, so you can try again, or email us at ");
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

// Someone who already joined sees their sealed letter again, not an empty form (both blocks stay in step).
const JOINED_KEY = "ss_wl_joined";
const joinedRecord = () => { try { return JSON.parse(localStorage.getItem(JOINED_KEY) || "null"); } catch (_) { return null; } };
const rememberJoined = (email, code) => { try { localStorage.setItem(JOINED_KEY, JSON.stringify({ email, code })); } catch (_) {} };

/* ---------- Waitlist: one email field, one button (the hero, and again at the close) ---------- */
(() => {
  const roots = $$("[data-waitlist]");
  if (!roots.length) return;

  // Who sent them here? ?ref=<code> comes from a waitlist friend, ?invite=<username> from the app.
  const params = new URLSearchParams(location.search);
  const store = (k, v) => { try { v ? localStorage.setItem(k, v) : 0; return localStorage.getItem(k) || ""; } catch (_) { return v || ""; } };
  const ref = store("ss_wl_ref", /^[a-z0-9]{8}$/.test(params.get("ref") || "") ? params.get("ref") : "");
  const invitedBy = store("ss_wl_invite", (params.get("invite") || "").replace(/[^A-Za-z0-9_.]/g, "").slice(0, 30));
  roots.forEach((root) => initWaitlist(root, ref, invitedBy));
})();

function initWaitlist(root, ref, invitedBy) {
  const form = $(".wl-form", root);
  const done = $(".wl-done", root);
  const emailInput = $(".wl-email", root);
  const err = $(".wl-error", root);
  const submit = $(".wl-submit", root);
  const label = submit.innerHTML;

  // Show the saved state without replaying the sealing animation.
  const restore = (email, code) => {
    savedEmail = email;
    $(".wl-done-email", root).textContent = email;
    const to = $(".wl-letter-email", root);
    if (to) to.textContent = email;
    form.hidden = true;
    done.hidden = false;
    done.classList.add("restored");
    $(".wl-letter", root)?.classList.add("posted");
    showReferral(root, code, ref, { restored: true });
  };
  document.addEventListener("ss:waitlist-saved", (e) => { if (e.detail.from !== root) restore(e.detail.email, e.detail.code); });

  const invited = $(".wl-invited", root);
  if (invited && (invitedBy || ref)) {
    invited.textContent = invitedBy ? `@${invitedBy} saved you a place in line.` : "A friend saved you a place in line.";
    invited.hidden = false;
  }

  if (!SITE_CONFIG.waitlistEndpoint) {
    const note = $(".wl-demo", root);
    if (note) note.hidden = false;
  }

  // "N people are already waiting": the Worker's running total (no names or emails, just a number),
  // plus anyone who joined before the counter existed. Hidden until it reaches the minimum.
  const social = $(".wl-social", root);
  const totalEl = $(".wl-total", root);
  const totalLabel = $(".wl-total-label", root);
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

  // "Did you mean …@gmail.com?" for common domain slips. Only a suggestion: submitting again keeps what they typed.
  const hint = document.createElement("p");
  hint.className = "wl-hint";
  hint.setAttribute("role", "status");
  hint.hidden = true;
  err.after(hint);
  let hintedFor = "";
  const showHint = (email) => {
    const fix = emailTypoFix(email);
    hint.hidden = !fix;
    if (!fix) return false;
    hint.textContent = "Did you mean ";
    const use = document.createElement("button");
    use.type = "button";
    use.className = "wl-hint-fix";
    use.textContent = fix;
    use.onclick = () => { emailInput.value = fix; hint.hidden = true; emailInput.focus(); };
    hint.append(use, "?");
    hintedFor = email;
    return true;
  };
  emailInput.addEventListener("blur", () => { const v = emailInput.value.trim(); if (isEmail(v)) showHint(v); });

  emailInput.addEventListener("input", () => { err.textContent = ""; hint.hidden = true; emailInput.removeAttribute("aria-invalid"); });

  // "Change email" after joining: reopen the form with their address, and tell us which one it replaces.
  let savedEmail = "";
  let replaces = "";
  $(".wl-change", root)?.addEventListener("click", () => {
    replaces = savedEmail;
    done.hidden = true;
    form.hidden = false;
    submit.disabled = false;
    submit.innerHTML = label;
    emailInput.value = savedEmail;
    emailInput.focus();
    emailInput.select();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!isEmail(email)) {
      err.textContent = email ? "That email doesn't look quite right. Check for a typo?" : "Add your email so we can tell you when it's ready.";
      emailInput.setAttribute("aria-invalid", "true");
      emailInput.focus();
      return;
    }
    // First submit with a likely typo: show the suggestion and wait. A second submit goes through as typed.
    if (email !== hintedFor && showHint(email)) return;
    submit.disabled = true;
    submit.textContent = "Saving your place…";
    try {
      const code = await referralCode(email);
      await submitTo(
        SITE_CONFIG.waitlistEndpoint,
        {
          email, device: "ios", app: "EpistleChat",
          referral_code: code, referred_by: ref || undefined, invited_by: invitedBy || undefined,
          replaces: replaces || undefined,
          _subject: replaces ? "EpistleChat waitlist: email changed" : "EpistleChat waitlist signup (iOS)",
        },
        "ss_waitlist"
      );
      savedEmail = email;
      hint.hidden = true;
      rememberJoined(email, code);
      done.classList.remove("restored");
      $(".wl-done-email", root).textContent = email;
      const letterTo = $(".wl-letter-email", root);
      if (letterTo) letterTo.textContent = email;
      form.hidden = true;
      done.hidden = false;
      postLetter(root);
      showReferral(root, code, ref);
      $("h2", done)?.focus();
      document.dispatchEvent(new CustomEvent("ss:waitlist-saved", { detail: { email, code, from: root } }));
    } catch (_) {
      submit.disabled = false;
      submit.innerHTML = label;
      err.innerHTML = "";
      err.append("We couldn't save your place just now. Try again in a moment, or email ");
      const a = document.createElement("a");
      a.href = `mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent("EpistleChat waitlist")}`;
      a.textContent = SITE_CONFIG.contactEmail;
      err.append(a, " and we'll add you by hand.");
    }
  });

  // Deferred so the helpers declared further down this file (referralLink etc.) exist first.
  const joined = joinedRecord();
  if (joined?.email && joined?.code) queueMicrotask(() => restore(joined.email, joined.code));
}

// Domains people often mistype, and what they meant.
const DOMAIN_FIXES = {
  "gmial.com": "gmail.com", "gmal.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gnail.com": "gmail.com", "gmail.co": "gmail.com",
  "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com", "hotmail.co": "hotmail.com",
  "yahooo.com": "yahoo.com", "yaho.com": "yahoo.com", "yahoo.co": "yahoo.com",
  "outlok.com": "outlook.com", "outlook.co": "outlook.com",
  "iclod.com": "icloud.com", "icoud.com": "icloud.com", "icloud.co": "icloud.com",
};
/** The corrected address for a likely domain typo ("gmial.com", "….con"), or "" when it looks fine. */
function emailTypoFix(email) {
  const at = email.lastIndexOf("@");
  if (at < 1) return "";
  const domain = email.slice(at + 1).toLowerCase();
  const fixed = DOMAIN_FIXES[domain] || (/\.(con|cmo|ocm|vom)$/.test(domain) ? domain.replace(/\.[a-z]+$/, ".com") : "");
  return fixed ? email.slice(0, at + 1) + fixed : "";
}

/** Sign-ups from before the live counter existed (set in the site editor). */
const waitlistOffset = () => Math.max(0, Math.floor(Number(window.SS_SITE?.waitlist_count_offset) || 0));

/* ---------- Waitlist referrals: link, friend counter, share ---------- */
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

function showReferral(root, code, ref, { restored = false } = {}) {
  const url = referralLink(code);
  const shareText = "I just joined the EpistleChat waitlist: private chats and beautiful letters. Join me:";
  const note = $(".wl-share-note", root);
  const say = (msg) => { if (note) note.textContent = msg; };
  $(".wl-ref-url", root).value = url;

  // One Share button: the system share sheet where there is one, otherwise copy the link.
  const share = $(".wl-ref-share", root);
  share.onclick = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "EpistleChat", text: shareText, url }); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); }
    catch (_) { const i = $(".wl-ref-url", root); i.select(); document.execCommand("copy"); }
    say("Link copied. Paste it anywhere you talk to your people.");
  };

  // Friend counter (only when the referral Worker is connected).
  const endpoint = SITE_CONFIG.referralEndpoint.replace(/\/+$/, "");
  if (!endpoint) return;
  const meter = $(".wl-ref-meter", root);
  const render = (count) => {
    if (!count) return;
    meter.hidden = false;
    $(".wl-ref-count", meter).textContent = count === 1 ? "1 friend has joined with your link." : `${count} friends have joined with your link.`;
  };
  const refresh = () => fetch(`${endpoint}/referral/${code}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d && render(Number(d.count) || 0))
    .catch(() => {});
  // A returning visitor is already registered: just read their count.
  if (restored) { refresh(); return; }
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
      const pos = $(".wl-position", root);
      if (pos) { pos.textContent = `You're #${place.toLocaleString()} in line.`; pos.hidden = false; }
      root.dispatchEvent(new CustomEvent("ss:waitlist-joined", { detail: { total: place } }));
    })
    .catch(() => {})
    .finally(refresh);
  // Re-check when they come back from sharing.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
}

/* ---------- The visitor's envelope: postmarked with their place in line once it's known ---------- */
function postLetter(root) {
  const letter = $(".wl-letter", root);
  if (!letter) return;
  // CSS writes the address and presses the seal (done by ~2.1s); the stamp waits for both.
  const sealedAt = performance.now() + (reduceMotion ? 0 : 2100);
  let posted = false;
  const post = (place) => {
    if (posted) return;
    posted = true;
    const date = $(".pm-date", letter);
    if (date && place) {
      date.textContent = `#${place.toLocaleString()}`;
      date.closest(".postmark").classList.add("has-place");
    }
    setTimeout(() => letter.classList.add("posted"), Math.max(0, sealedAt - performance.now()));
  };
  // Only new sign-ups get a number; without one (or if the Worker is slow), it's stamped "SEALED".
  root.addEventListener("ss:waitlist-joined", (e) => post(e.detail.total), { once: true });
  setTimeout(() => post(0), reduceMotion ? 1500 : 4000);
}

/* ---------- Support: search ---------- */
(() => {
  const root = $("#support");
  if (!root) return;
  const input = $("#faq-search", root);
  const items = $$(".faq-item", root);
  const empty = $(".empty", root);
  const count = $(".result-count", root);

  items.forEach((it) => {
    const q = $("summary .q", it), a = $(".answer", it);
    it._q = q.textContent; it._a = a.innerHTML;
  });

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Wrap matches in <mark> inside the existing text nodes, so links in the answers keep working.
  const markIn = (el, term) => {
    if (!term) return;
    const find = new RegExp(esc(term), "i"), all = new RegExp(esc(term), "gi");
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (find.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const text = n.nodeValue, frag = document.createDocumentFragment();
      let last = 0;
      text.replace(all, (m, at) => {
        frag.append(text.slice(last, at));
        const mark = document.createElement("mark");
        mark.textContent = m;
        frag.append(mark);
        last = at + m.length;
        return m;
      });
      frag.append(text.slice(last));
      n.replaceWith(frag);
    });
  };

  const apply = () => {
    const term = input.value.trim();
    const lower = term.toLowerCase();
    let shown = 0;
    items.forEach((it) => {
      const plainA = it._a.replace(/<[^>]+>/g, "");
      const show = !lower || it._q.toLowerCase().includes(lower) || plainA.toLowerCase().includes(lower);
      it.hidden = !show;
      const qEl = $("summary .q", it), aEl = $(".answer", it);
      qEl.textContent = it._q;
      aEl.innerHTML = it._a;
      markIn(qEl, term);
      markIn(aEl, term);
      if (show) shown++;
      if (show && lower && !it.open && plainA.toLowerCase().includes(lower)) it.open = true;
    });
    empty.hidden = shown !== 0;
    count.textContent = `${shown} ${shown === 1 ? "article" : "articles"}`;
  };

  input.addEventListener("input", apply);
  $("#faq-form", root).addEventListener("submit", (e) => { e.preventDefault(); apply(); });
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
