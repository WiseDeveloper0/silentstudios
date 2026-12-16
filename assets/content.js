/* ==========================================================
   SilentStudios — editable content loader
   Text and images live in /content/*.json and are edited at
   /admin (Pages CMS). The HTML keeps the same text as a
   fallback, so the site still works if a file fails to load.
   ========================================================== */

(() => {
  // Hidden "before" states (demo rows waiting to fade in) only apply when scripts actually run.
  document.documentElement.classList.add("js");
  const page = document.body.dataset.page; // home | epistlechat | kraylus | support
  const files = ["site", page].filter(Boolean);

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // [text](link) → link; everything else is plain text
  const md = (s) =>
    esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) =>
      /^(https?:|mailto:|[\w./#-]+$)/i.test(u) ? `<a href="${u}">${t}</a>` : t
    );
  const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

  const LISTS = {
    "home.values": (items) =>
      items.map((v) => `<li><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`).join(""),
    "epistlechat.styles": (items) =>
      items.map((s) => `<li class="rack-slot"><b>${esc(s.name)}</b><span>${esc(s.text)}</span></li>`).join(""),
    "epistlechat.features": (items) =>
      items.map((f) => `<li><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join(""),
    "epistlechat.highlights": (items) =>
      items.map((h) => `<li>${esc(h)}</li>`).join(""),
    "epistlechat.letter_extras": (items) =>
      items.map((x) => `<li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join(""),
    "epistlechat.groups": (items) =>
      items.map((g) => `<li><h3>${esc(g.title)}</h3>${g.text ? `<p>${esc(g.text)}</p>` : ""}${
        g.points?.length ? `<ul>${g.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>` : ""}</li>`).join(""),
    "kraylus.explore": (items) =>
      items.map((f) => `<li><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join(""),
    "kraylus.roadmap": (items) =>
      items.map((r) => `<li${r.done ? ' class="done"' : ""}><h3>${esc(r.title)} <small>${esc(String(r.when || "").toLowerCase())}</small></h3><p>${esc(r.text)}</p></li>`).join(""),
    "support.faqs": (items) =>
      items.map((f) => `<details class="faq-item" data-cat="${esc(f.category)}">
        <summary><span class="q">${esc(f.question)}</span><span class="plus" aria-hidden="true"></span></summary>
        <div class="answer">${md(f.answer)}</div></details>`).join(""),
  };

  const apply = (data) => {
    // plain text
    document.querySelectorAll("[data-c]").forEach((el) => {
      const v = get(data, el.dataset.c);
      if (typeof v === "string" && v.trim()) el.textContent = v;
    });
    document.querySelectorAll("[data-c-meta]").forEach((el) => {
      const v = get(data, el.dataset.cMeta);
      if (typeof v === "string" && v.trim()) el.content = v;
    });
    // images
    document.querySelectorAll("[data-c-src]").forEach((el) => {
      const v = get(data, el.dataset.cSrc);
      if (typeof v === "string" && v.trim()) el.src = v.replace(/^\//, "");
    });
    document.querySelectorAll("[data-c-alt]").forEach((el) => {
      const v = get(data, el.dataset.cAlt);
      if (typeof v === "string" && v.trim()) el.alt = v;
    });
    // formatted text from the editor's rich-text fields (legal pages)
    document.querySelectorAll("[data-c-html]").forEach((el) => {
      const v = get(data, el.dataset.cHtml);
      if (typeof v === "string" && v.trim()) el.innerHTML = v;
    });
    // statement: *word* and _words_ get the lamp's light
    document.querySelectorAll("[data-c-rich]").forEach((el) => {
      const v = get(data, el.dataset.cRich);
      if (typeof v !== "string" || !v.trim()) return;
      el.innerHTML = esc(v)
        .replace(/\*([^*]+)\*/g, '<span data-accent="accent">$1</span>')
        .replace(/_([^_]+)_/g, '<span data-accent="accent2">$1</span>');
    });
    // lists
    document.querySelectorAll("[data-list]").forEach((el) => {
      const v = get(data, el.dataset.list);
      const render = LISTS[el.dataset.list];
      if (Array.isArray(v) && v.length && render) el.innerHTML = render(v);
    });
    // contact email everywhere
    const email = get(data, "site.contact_email");
    if (email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
        if (a.textContent.includes("@")) a.firstChild.textContent = a.children.length ? email + " " : email;
        a.href = `mailto:${email}`;
      });
      document.querySelectorAll(".answer").forEach((el) => {
        el.innerHTML = el.innerHTML.replaceAll("support@silentstudios.online", esc(email));
      });
    }
    // footer tagline
    const tag = get(data, "site.footer_tagline");
    if (tag) document.querySelectorAll("[data-c-tagline]").forEach((el) => (el.textContent = tag));
    window.SS_SITE = data.site || {};
  };

  const load = (name) =>
    fetch(`content/${name}.json`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));

  // The page never waits more than 2.5s: after that it runs on the copy already in the HTML,
  // and a late answer is dropped so it can't re-render lists the scripts have already wired up.
  let gaveUp = false;
  const content = Promise.all(files.map(load))
    .then((parts) => {
      if (gaveUp) return;
      const data = {};
      files.forEach((f, i) => (data[f] = parts[i]));
      try { apply(data); } catch (e) { console.error("[SilentStudios] content error", e); }
    });
  window.SS_CONTENT_READY = Promise.race([
    content,
    new Promise((done) => setTimeout(() => { gaveUp = true; done(); }, 2500)),
  ]);
})();
