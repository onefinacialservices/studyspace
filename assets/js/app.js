/* ============================================================
   StudySpace app
   ============================================================ */

(function () {
  "use strict";

  const DATA = window.STUDY_DATA || { subjects: [], materials: [] };
  const MATERIALS = DATA.materials || [];
  const SUBJECTS = DATA.subjects || [];
  const YEARS = (() => {
    const found = [];
    MATERIALS.forEach((m) => {
      if (m.year && /^\d{4}$/.test(String(m.year)) && found.indexOf(String(m.year)) === -1) {
        found.push(String(m.year));
      }
    });
    return found.sort((a, b) => Number(b) - Number(a));
  })();

  const TIERS = [
    {
      id: "Easy",
      label: "Easy Practice",
      tone: "mint",
      desc: "Warm-up sets that build confidence, one small win at a time.",
    },
    {
      id: "Medium",
      label: "Medium Practice",
      tone: "butter",
      desc: "Balanced sets for steady, exam-ready revision.",
    },
    {
      id: "Hard",
      label: "Hard Practice",
      tone: "rose",
      desc: "Full-weight sets that feel just like the real paper.",
    },
  ];

  const TONE_BG = {
    peach: "#eaf0ff",
    mint: "#e5f7ef",
    lavender: "#f0eaff",
    sky: "#e8f5fb",
    butter: "#fff3df",
    rose: "#ffebef",
    slate: "#eef1f6",
  };

  const STORE = {
    bookmarks: "studyspace:bookmarks",
    recent: "studyspace:recent",
    theme: "studyspace:theme",
    view: "studyspace:view",
  };

  // The Android build loads the site from a bundled asset host.
  // "?packaged=1" lets the same code path be tested in a normal browser.
  const PACKAGED_APP =
    location.hostname === "appassets.androidplatform.net" ||
    new URLSearchParams(location.search).has("packaged");
  let packagedWorkerUrl = null;

  /* ---------- icons ---------- */

  const ICONS = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    folder:
      '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    library:
      '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    layers:
      '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    fileText:
      '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    download:
      '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    external:
      '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    grid:
      '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    sparkle:
      '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  };

  function icon(name, size = 18) {
    return (
      '<svg viewBox="0 0 24 24" width="' +
      size +
      '" height="' +
      size +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || "") +
      "</svg>"
    );
  }

  /* ---------- helpers ---------- */

  const $ = (sel, root = document) => root.querySelector(sel);

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatSize(bytes) {
    if (!bytes) return "PDF";
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function plural(n, word, pluralWord) {
    return n + " " + (n === 1 ? word : pluralWord || word + "s");
  }

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* storage unavailable — the app still works for this session */
    }
  }

  function getBookmarks() {
    const ids = readStore(STORE.bookmarks, []);
    return Array.isArray(ids) ? ids : [];
  }

  function isBookmarked(id) {
    return getBookmarks().indexOf(id) !== -1;
  }

  function getRecents() {
    const rows = readStore(STORE.recent, []);
    return Array.isArray(rows) ? rows : [];
  }

  function touchRecent(id) {
    const rows = getRecents().filter((row) => row && row.id !== id);
    rows.unshift({ id: id, at: Date.now() });
    writeStore(STORE.recent, rows.slice(0, 8));
  }

  function timeAgo(ts) {
    if (!ts) return "Added";
    const diff = Date.now() - ts;
    const mins = Math.round(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return mins + "m ago";
    const hours = Math.round(mins / 60);
    if (hours < 24) return hours + "h ago";
    const days = Math.round(hours / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return days + "d ago";
    return new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  }

  function materialById(id) {
    return MATERIALS.find((m) => m.id === id) || null;
  }

  function subjectByKey(key) {
    return SUBJECTS.find((s) => s.key === key) || null;
  }

  function groupText(m) {
    if (m.year) return m.year;
    if (m.tier) return m.tier;
    return "Answer key";
  }

  function kindShort(m) {
    if (m.kind === "Answer Key") return "Answer key";
    if (m.kind === "Practice Set") return "Practice set";
    return "Question paper";
  }

  function pdfSheet(small) {
    return (
      '<span class="pdf-sheet' +
      (small ? " small" : "") +
      '"><span class="pdf-mark">PDF</span><span class="pdf-lines"></span></span>'
    );
  }

  /* ---------- state / routing ---------- */

  const app = $("#app");
  const view = $("#view");
  const readerRoot = $("#reader-root");
  const crumbsEl = $("#breadcrumbs");
  const toastEl = $("#toast");

  let currentRoute = { page: "home", param: null };
  let filters = { subject: "all", collection: "all" };
  let layout = readStore(STORE.view, "grid") === "list" ? "list" : "grid";
  let readerFromApp = false;
  let savedScroll = null;
  let toastTimer = null;
  let pdfToken = 0;
  let pdfLoadingTask = null;
  let pdfObserver = null;

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    return { page: parts[0] || "home", param: parts[1] || null };
  }

  function go(route) {
    if (location.hash === route) {
      render();
    } else {
      location.hash = route;
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------- sidebar ---------- */

  function buildSubjectNav() {
    const nav = $("#subject-nav");
    nav.innerHTML = SUBJECTS.map(
      (s) =>
        '<button class="nav-item" data-route="#/subject/' +
        esc(s.key) +
        '"><span class="subject-dot ' +
        esc(s.tone) +
        '"></span>' +
        esc(s.name) +
        "</button>"
    ).join("");
  }

  function setActiveNav(route) {
    document.querySelectorAll(".nav-item[data-route]").forEach((btn) => {
      const target = btn.getAttribute("data-route");
      let active = false;
      if (target === "#/home") active = route.page === "home";
      else if (target === "#/folders")
        active = route.page === "folders" || route.page === "folder";
      else if (target === "#/library")
        active = route.page === "library";
      else if (target === "#/bookmarks") active = route.page === "bookmarks";
      else if (target.indexOf("#/subject/") === 0)
        active =
          route.page === "subject" &&
          target === "#/subject/" + route.param;
      btn.classList.toggle("active", active);
    });
    if (route.page === "subject") {
      const all = document.querySelector('.nav-item[data-route="#/library"]');
      if (all) all.classList.remove("active");
    }
  }

  function closeMenu() {
    $("#sidebar").classList.remove("open");
    $("#scrim").classList.remove("show");
  }

  function openMenu() {
    $("#sidebar").classList.add("open");
    $("#scrim").classList.add("show");
  }

  /* ---------- theme ---------- */

  function currentTheme() {
    const stored = readStore(STORE.theme, null);
    if (stored === "dark" || stored === "light") return stored;
    return "light";
  }

  function applyTheme(theme) {
    app.classList.toggle("dark", theme === "dark");
    document
      .querySelectorAll(".theme-btn")
      .forEach((btn) => {
        btn.innerHTML = icon(theme === "dark" ? "sun" : "moon", 18);
        btn.setAttribute(
          "aria-label",
          theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
        );
        btn.title = theme === "dark" ? "Light mode" : "Dark mode";
      });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#111a2a" : "#f8fafc");

    if (PACKAGED_APP && window.StudySpaceApp) {
      try {
        window.StudySpaceApp.setDark(theme === "dark");
      } catch (err) {
        /* theme bridge is optional */
      }
    }
  }

  function toggleTheme() {
    const next = app.classList.contains("dark") ? "light" : "dark";
    writeStore(STORE.theme, next);
    applyTheme(next);
  }

  /* ---------- cards ---------- */

  function materialCard(m) {
    const saved = isBookmarked(m.id);
    return (
      '<article class="material-card">' +
      '<button class="pdf-preview tone-' +
      esc(m.tone) +
      '" data-open="' +
      esc(m.id) +
      '" aria-label="Open ' +
      esc(m.title) +
      '">' +
      pdfSheet(false) +
      '<span class="page-count">' +
      esc(kindShort(m)) +
      "</span></button>" +
      '<div class="material-copy">' +
      '<span class="eyebrow">' +
      esc(m.subject) +
      " &middot; " +
      esc(groupText(m)) +
      "</span>" +
      "<h3>" +
      esc(m.title) +
      "</h3>" +
      '<div class="material-meta"><span>' +
      esc(kindShort(m)) +
      "</span><span>" +
      esc(formatSize(m.size)) +
      "</span></div>" +
      "</div>" +
      '<div class="card-actions">' +
      '<button class="text-action" data-open="' +
      esc(m.id) +
      '">Open' +
      icon("arrowRight", 13) +
      "</button>" +
      '<button class="icon-action bookmark-btn' +
      (saved ? " active" : "") +
      '" data-bookmark="' +
      esc(m.id) +
      '" aria-label="' +
      (saved ? "Remove bookmark" : "Bookmark this material") +
      '" aria-pressed="' +
      saved +
      '">' +
      icon("bookmark", 15) +
      "</button>" +
      '<a class="icon-action" href="' +
      esc(m.file) +
      '" download aria-label="Download PDF" title="Download PDF">' +
      icon("download", 15) +
      "</a>" +
      "</div></article>"
    );
  }

  function materialsMarkup(items, mode) {
    if (!items.length) {
      return (
        '<div class="empty-state">' +
        icon("fileText", 34) +
        "<h3>Nothing here yet</h3>" +
        "<p>Try another subject or collection.</p></div>"
      );
    }
    const cls = mode === "list" ? "materials-list" : "materials-grid";
    return '<div class="' + cls + '">' + items.map(materialCard).join("") + "</div>";
  }

  /* ---------- views ---------- */

  function viewHome() {
    const total = MATERIALS.length;
    const subjects = SUBJECTS.map((s) => {
      const count = MATERIALS.filter((m) => m.subjectKey === s.key).length;
      return (
        '<button class="subject-card" data-route="#/subject/' +
        esc(s.key) +
        '">' +
        '<span class="subject-symbol ' +
        esc(s.tone) +
        '">' +
        esc(s.glyph) +
        "</span>" +
        '<div class="subject-info"><strong>' +
        esc(s.name) +
        "</strong><small>" +
        esc(s.full) +
        "</small></div>" +
        '<span class="resource-count">' +
        icon("fileText", 12) +
        plural(count, "material") +
        "</span></button>"
      );
    }).join("");

    const recentRows = recentMaterials();
    const recent = recentRows
      .map((row) => {
        const m = row.material;
        return (
          '<button class="recent-row" data-open="' +
          esc(m.id) +
          '">' +
          '<span class="mini-pdf" style="background:' +
          (TONE_BG[m.tone] || "#eef3ff") +
          '">' +
          pdfSheet(true) +
          "</span>" +
          "<div><strong>" +
          esc(m.title) +
          "</strong><small>" +
          esc(m.subject) +
          " &middot; " +
          esc(kindShort(m)) +
          "</small></div>" +
          '<span class="date">' +
          esc(row.date) +
          "</span></button>"
        );
      })
      .join("");

    const cont = continueMaterial();
    const continueCard = cont
      ? '<button class="continue-card" data-open="' +
        esc(cont.id) +
        '">' +
        '<span class="continue-thumb" style="background:' +
        (TONE_BG[cont.tone] || "#eef3ff") +
        '">' +
        pdfSheet(false) +
        "</span>" +
        "<div>" +
        '<span class="eyebrow">' +
        (getRecents().length ? "Pick up where you left off" : "Start here") +
        "</span>" +
        "<h3>" +
        esc(cont.title) +
        "</h3>" +
        "<small>" +
        esc(cont.year || cont.tier || "Class 10") +
        " &middot; " +
        esc(kindShort(cont)) +
        " &middot; " +
        esc(formatSize(cont.size)) +
        "</small></div>" +
        '<span class="continue-arrow">' +
        icon("arrowRight", 18) +
        "</span></button>"
      : "";

    const shortcuts = [
      {
        icon: "library",
        label: "All Materials",
        small: plural(total, "file"),
        route: "#/library",
      },
      {
        icon: "fileText",
        label: "2025 Papers",
        small: plural(countYear("2025"), "paper"),
        route: "#/folder/2025",
      },
      {
        icon: "layers",
        label: "Practice Sets",
        small: plural(21, "set"),
        route: "#/folders",
      },
      {
        icon: "check",
        label: "Answer Keys",
        small: plural(countAnswers(), "key", "keys"),
        route: "#/folder/answers",
      },
      {
        icon: "bookmark",
        label: "Bookmarks",
        small: plural(getBookmarks().length, "saved", "saved"),
        route: "#/bookmarks",
      },
    ]
      .map(
        (s) =>
          '<button class="shortcut" data-route="' +
          s.route +
          '"><span>' +
          icon(s.icon, 16) +
          "</span><strong>" +
          esc(s.label) +
          "</strong><small>" +
          esc(s.small) +
          "</small></button>"
      )
      .join("");

    return (
      '<section class="view">' +
      '<div class="welcome">' +
      "<div>" +
      '<span class="welcome-kicker"><span class="kicker-line"></span>Your study library</span>' +
      "<h1>Welcome back to <em>StudySpace.</em></h1>" +
      "<p>Every Class 10 question paper, practice set and answer key &mdash; gathered in one calm place.</p>" +
      "</div>" +
      '<div class="welcome-art"><img src="assets/img/logo.png" alt="StudySpace" draggable="false" /></div>' +
      "</div>" +

      '<div class="section-block">' +
      '<div class="section-heading"><div><h2>Subjects</h2><p>Jump straight into a subject</p></div>' +
      '<button class="view-link" data-route="#/library">All materials' +
      icon("arrowRight", 14) +
      "</button></div>" +
      '<div class="subject-grid">' +
      subjects +
      "</div></div>" +

      '<div class="section-block">' +
      '<div class="section-heading"><div><h2>Shortcuts</h2><p>The fastest way around</p></div></div>' +
      '<div class="shortcut-grid">' +
      shortcuts +
      "</div></div>" +

      '<div class="content-columns">' +
      '<div class="section-block"><div class="section-heading"><div><h2>Continue reading</h2><p>One page at a time</p></div></div>' +
      continueCard +
      "</div>" +
      '<div class="section-block"><div class="section-heading"><div><h2>Recent files</h2><p>Freshly added and recently opened</p></div>' +
      '<button class="view-link" data-route="#/library">View all' +
      icon("arrowRight", 14) +
      "</button></div>" +
      '<div class="recent-list">' +
      recent +
      "</div></div>" +
      "</div>" +

      "</section>"
    );
  }

  function countYear(year) {
    return MATERIALS.filter((m) => m.year === year).length;
  }

  function countAnswers() {
    return MATERIALS.filter((m) => m.kind === "Answer Key").length;
  }

  function recentMaterials() {
    const rows = getRecents();
    const seen = {};
    const out = [];
    rows.forEach((row) => {
      const m = materialById(row.id);
      if (m && !seen[m.id]) {
        seen[m.id] = true;
        out.push({ material: m, date: timeAgo(row.at) });
      }
    });
    if (out.length < 4) {
      const fallback = MATERIALS.slice()
        .sort((a, b) => {
          const ay = Number(a.year) || 0;
          const by = Number(b.year) || 0;
          return by - ay;
        })
        .slice()
        .filter((m) => m.year === "2025" && !seen[m.id])
        .slice(0, 4 - out.length);
      fallback.forEach((m) => {
        seen[m.id] = true;
        out.push({ material: m, date: "New" });
      });
    }
    return out.slice(0, 4);
  }

  function continueMaterial() {
    const rows = getRecents();
    if (rows.length) {
      const m = materialById(rows[0].id);
      if (m) return m;
    }
    return (
      MATERIALS.find((m) => m.year === "2025" && m.subjectKey === "science") ||
      MATERIALS[0] ||
      null
    );
  }

  function folderMeta(id) {
    if (id === "answers") {
      return {
        id: "answers",
        label: "Answer Keys",
        eyebrow: "Collection",
        desc: "Model answers for every practice set, so you can check your work.",
        tone: "lavender",
        icon: "check",
      };
    }
    if (YEARS.indexOf(id) !== -1) {
      return {
        id: id,
        label: id + " Question Papers",
        eyebrow: "Year",
        desc:
          "Board question papers from " +
          id +
          ", kept together and ready to open.",
        tone: "sky",
        icon: "folder",
      };
    }
    const tier = TIERS.find((t) => t.id === id);
    if (tier) {
      return {
        id: tier.id,
        label: tier.label,
        eyebrow: "Practice",
        desc: tier.desc,
        tone: tier.tone,
        icon: "layers",
      };
    }
    return null;
  }

  function viewFolders() {
    const yearCards = YEARS.map((year, index) => {
      const count = countYear(year);
      const tones = ["sky", "lavender", "peach", "mint", "butter"];
      return folderCard({
        id: year,
        label: year + " Question Papers",
        desc: "Board papers and model papers from " + year + ".",
        meta: plural(count, "paper"),
        tone: tones[index % tones.length],
        icon: "folder",
      });
    }).join("");

    const tierCards = TIERS.map((tier) => {
      const count = MATERIALS.filter(
        (m) => m.tier === tier.id && m.kind === "Practice Set"
      ).length;
      return folderCard({
        id: tier.id,
        label: tier.label,
        desc: tier.desc,
        meta: plural(count, "set") + " · " + plural(count, "answer key"),
        tone: tier.tone,
        icon: "layers",
      });
    }).join("");

    const answerCard = folderCard({
      id: "answers",
      label: "Answer Keys",
      desc: "Every model answer in one place, across all three levels.",
      meta: plural(countAnswers(), "key", "keys"),
      tone: "slate",
      icon: "check",
    });

    return (
      '<section class="view library-view">' +
      '<div class="library-hero"><div>' +
      '<span class="welcome-kicker"><span class="kicker-line"></span>Collections</span>' +
      "<h1>Folders</h1>" +
      "<p>Everything sorted the way you would sort it yourself.</p>" +
      "</div>" +
      '<div class="library-count"><strong>' +
      (YEARS.length + TIERS.length + 1) +
      "</strong>collections</div></div>" +
      '<div class="folder-grid">' +
      yearCards +
      tierCards +
      answerCard +
      "</div>" +
      '<div class="folder-tip">' +
      icon("info", 18) +
      "<div><strong>A small daily habit beats a long weekend</strong>" +
      "<span>Open one paper, set a timer, and mark what you got wrong. That is the whole trick.</span></div>" +
      "</div></section>"
    );
  }

  function folderCard(f) {
    return (
      '<button class="folder-card" data-route="#/folder/' +
      esc(f.id) +
      '">' +
      '<span class="folder-icon ' +
      esc(f.tone) +
      '">' +
      icon(f.icon, 20) +
      "</span>" +
      '<span class="folder-copy"><small>' +
      esc(f.eyebrow || "Collection") +
      "</small><strong>" +
      esc(f.label) +
      "</strong><small>" +
      esc(f.desc) +
      '</small><span class="folder-meta">' +
      esc(f.meta) +
      "</span></span></button>"
    );
  }

  function folderMaterials(id) {
    if (id === "answers") {
      return MATERIALS.filter((m) => m.kind === "Answer Key").sort(bySubject);
    }
    if (YEARS.indexOf(id) !== -1) {
      return MATERIALS.filter((m) => m.year === id).sort(bySubject);
    }
    if (TIERS.some((t) => t.id === id)) {
      return MATERIALS.filter(
        (m) => m.tier === id && m.kind === "Practice Set"
      ).sort(bySubject);
    }
    return [];
  }

  function tierAnswers(id) {
    return MATERIALS.filter(
      (m) => m.tier === id && m.kind === "Answer Key"
    ).sort(bySubject);
  }

  function bySubject(a, b) {
    const ai = SUBJECTS.findIndex((s) => s.key === a.subjectKey);
    const bi = SUBJECTS.findIndex((s) => s.key === b.subjectKey);
    return ai - bi;
  }

  function viewFolder(id) {
    const meta = folderMeta(id);
    if (!meta) return null;
    const items = folderMaterials(id);
    const tier = TIERS.some((t) => t.id === id);
    const answers = tier ? tierAnswers(id) : [];

    return (
      '<section class="view library-view">' +
      '<div class="folder-breadcrumb"><button data-route="#/folders">Folders</button>' +
      icon("chevronRight", 12) +
      "<span>" +
      esc(meta.label) +
      "</span></div>" +
      '<div class="folder-header" style="margin-top:18px"><div>' +
      '<span class="welcome-kicker"><span class="kicker-line"></span>' +
      esc(meta.eyebrow) +
      "</span>" +
      "<h1>" +
      esc(meta.label) +
      "</h1>" +
      "<p>" +
      esc(meta.desc) +
      "</p></div>" +
      '<div class="folder-tools"><span class="filter-btn">' +
      icon("fileText", 14) +
      plural(items.length + answers.length, "file") +
      "</span></div></div>" +
      (tier
        ? '<div class="subsection" style="margin-top:0"><div class="subsection-heading"><h2>Practice sets</h2><span>' +
          plural(items.length, "set") +
          "</span></div>" +
          materialsMarkup(items, layout) +
          "</div>" +
          '<div class="subsection"><div class="subsection-heading"><h2>Answer keys</h2><span>Check your work</span></div>' +
          materialsMarkup(answers, layout) +
          "</div>"
        : materialsMarkup(items, layout)) +
      "</section>"
    );
  }

  function collectionMatches(m, collection) {
    if (collection === "all") return true;
    if (collection === "answers") return m.kind === "Answer Key";
    if (YEARS.indexOf(collection) !== -1) return m.year === collection;
    if (TIERS.some((t) => t.id === collection))
      return m.tier === collection && m.kind === "Practice Set";
    return true;
  }

  function libraryItems() {
    let items = MATERIALS.slice();
    if (filters.subject !== "all") {
      items = items.filter((m) => m.subjectKey === filters.subject);
    }
    items = items.filter((m) => collectionMatches(m, filters.collection));
    return items.sort((a, b) => {
      const ay = Number(a.year) || 0;
      const by = Number(b.year) || 0;
      if (ay !== by) return by - ay;
      const at = a.tier ? TIERS.findIndex((t) => t.id === a.tier) : 9;
      const bt = b.tier ? TIERS.findIndex((t) => t.id === b.tier) : 9;
      if (at !== bt) return at - bt;
      return bySubject(a, b);
    });
  }

  function collectionSelect() {
    const options = [
      { value: "all", label: "All collections" },
      ...YEARS.map((y) => ({ value: y, label: y + " papers" })),
      ...TIERS.map((t) => ({ value: t.id, label: t.id + " practice" })),
      { value: "answers", label: "Answer keys" },
    ];
    return (
      '<select data-filter="collection" aria-label="Filter by collection">' +
      options
        .map(
          (o) =>
            '<option value="' +
            o.value +
            '"' +
            (filters.collection === o.value ? " selected" : "") +
            ">" +
            esc(o.label) +
            "</option>"
        )
        .join("") +
      "</select>"
    );
  }

  function layoutToggle() {
    return (
      '<div class="layout-toggle" role="group" aria-label="Layout">' +
      '<button data-view="grid" class="' +
      (layout === "grid" ? "active" : "") +
      '" aria-label="Grid view" aria-pressed="' +
      (layout === "grid") +
      '">' +
      icon("grid", 15) +
      "</button>" +
      '<button data-view="list" class="' +
      (layout === "list" ? "active" : "") +
      '" aria-label="List view" aria-pressed="' +
      (layout === "list") +
      '">' +
      icon("list", 15) +
      "</button></div>"
    );
  }

  function viewLibrary() {
    const items = libraryItems();
    const subjectSelect =
      '<select data-filter="subject" aria-label="Filter by subject"><option value="all">All subjects</option>' +
      SUBJECTS.map(
        (s) =>
          '<option value="' +
          s.key +
          '"' +
          (filters.subject === s.key ? " selected" : "") +
          ">" +
          esc(s.name) +
          "</option>"
      ).join("") +
      "</select>";

    return (
      '<section class="view library-view">' +
      '<div class="library-hero"><div>' +
      '<span class="welcome-kicker"><span class="kicker-line"></span>The whole library</span>' +
      "<h1>All Materials</h1>" +
      "<p>Every paper, practice set and answer key in one place.</p>" +
      "</div>" +
      '<div class="library-count"><strong id="library-count-value">' +
      items.length +
      '</strong><span id="library-count-label">' +
      (items.length === 1 ? "material" : "materials") +
      "</span></div></div>" +
      '<div class="library-controls">' +
      subjectSelect +
      collectionSelect() +
      layoutToggle() +
      "</div>" +
      '<div id="library-results">' +
      materialsMarkup(items, layout) +
      "</div>" +
      "</section>"
    );
  }

  function viewSubject(key) {
    const subject = subjectByKey(key);
    if (!subject) return null;
    const items = MATERIALS.filter((m) => m.subjectKey === key)
      .filter((m) => collectionMatches(m, filters.collection))
      .sort((a, b) => {
        const ay = Number(a.year) || 0;
        const by = Number(b.year) || 0;
        if (ay !== by) return by - ay;
        const at = a.tier ? TIERS.findIndex((t) => t.id === a.tier) : 9;
        const bt = b.tier ? TIERS.findIndex((t) => t.id === b.tier) : 9;
        if (at !== bt) return at - bt;
        return 0;
      });
    const total = MATERIALS.filter((m) => m.subjectKey === key).length;

    return (
      '<section class="view library-view">' +
      '<div class="library-hero"><div>' +
      '<span class="welcome-kicker"><span class="kicker-line"></span>Subject</span>' +
      "<h1>" +
      esc(subject.name) +
      "</h1>" +
      "<p>" +
      esc(subject.full) +
      " &middot; " +
      plural(total, "material") +
      "</p>" +
      "</div>" +
      '<div class="library-count"><strong id="library-count-value">' +
      items.length +
      "</strong>showing</div></div>" +
      '<div class="library-controls">' +
      collectionSelect() +
      layoutToggle() +
      "</div>" +
      '<div id="library-results">' +
      materialsMarkup(items, layout) +
      "</div>" +
      "</section>"
    );
  }

  function viewBookmarks() {
    const ids = getBookmarks();
    const items = ids
      .map((id) => materialById(id))
      .filter(Boolean)
      .reverse();

    return (
      '<section class="view library-view">' +
      '<div class="library-hero"><div>' +
      '<span class="welcome-kicker"><span class="kicker-line"></span>Saved for later</span>' +
      "<h1>Bookmarks</h1>" +
      "<p>Your hand-picked materials, ready when you are.</p>" +
      "</div>" +
      '<div class="library-count"><strong>' +
      items.length +
      "</strong>saved</div></div>" +
      (items.length
        ? '<div id="library-results">' + materialsMarkup(items, "grid") + "</div>"
        : '<div class="empty-state">' +
          icon("bookmark", 34) +
          "<h3>No bookmarks yet</h3>" +
          "<p>Tap the bookmark icon on any material to keep it here.</p>" +
          '<div style="margin-top:18px"><button class="btn-primary" data-route="#/library">Browse all materials' +
          icon("arrowRight", 15) +
          "</button></div></div>") +
      "</section>"
    );
  }

  /* ---------- reader ---------- */

  function viewReader(id) {
    const m = materialById(id);
    if (!m) {
      go("#/library");
      return "";
    }
    touchRecent(m.id);
    const saved = isBookmarked(m.id);

    return (
      '<div class="reader-overlay" role="dialog" aria-modal="true" aria-label="' +
      esc(m.title) +
      '">' +
      '<div class="reader-top">' +
      '<div class="reader-brand">' +
      '<button class="filter-btn reader-back" data-close-reader aria-label="Back to library">' +
      icon("arrowLeft", 14) +
      "<span>Library</span></button>" +
      '<span class="brand-logo-tile"><img class="brand-logo" src="assets/img/logo.png" alt="StudySpace" draggable="false" /></span>' +
      '<span class="reader-title">' +
      esc(m.title) +
      "</span></div>" +
      "<div>" +
      '<button class="theme-btn" data-theme-toggle aria-label="Toggle theme"></button>' +
      '<button class="icon-action" data-close-reader aria-label="Close reader">' +
      icon("close", 18) +
      "</button></div></div>" +
      '<div class="reader-body"><div class="pdf-viewer" id="pdf-viewer">' +
      '<div class="pdf-viewer-status" id="pdf-status">Loading document&hellip;</div>' +
      '<div class="pdf-pages" id="pdf-pages"></div>' +
      "</div></div>" +
      '<div class="reader-toolbar">' +
      '<a class="btn-primary" href="' +
      esc(m.file) +
      '" download>' +
      icon("download", 15) +
      " <span>Download</span></a>" +
      (PACKAGED_APP
        ? ""
        : '<a class="btn-outline" href="' +
          esc(m.file) +
          '" target="_blank" rel="noopener">' +
          icon("external", 14) +
          " <span>Open in new tab</span></a>") +
      '<span class="toolbar-sep"></span>' +
      '<button class="bookmark-btn' +
      (saved ? " active" : "") +
      '" data-bookmark="' +
      esc(m.id) +
      '" aria-label="' +
      (saved ? "Remove bookmark" : "Bookmark this material") +
      '" aria-pressed="' +
      saved +
      '">' +
      icon("bookmark", 14) +
      "<span>" +
      (saved ? "Saved" : "Save") +
      "</span></button>" +
      '<span class="toolbar-sep"></span>' +
      "<span>" +
      esc(m.subject) +
      " &middot; " +
      esc(kindShort(m)) +
      " &middot; " +
      esc(formatSize(m.size)) +
      "</span>" +
      '<button data-close-reader class="reader-next">Close' +
      icon("close", 13) +
      "</button></div></div>"
    );
  }

  function renderReader(id) {
    const m = materialById(id);
    if (!m) {
      go("#/library");
      return;
    }
    stopPdf();
    touchRecent(m.id);
    const html = viewReader(id);
    readerRoot.innerHTML = html;
    document.body.classList.add("reader-open");
    applyTheme(currentTheme());
    mountPdf(m);
  }

  function stopPdf() {
    pdfToken++;
    if (pdfObserver) {
      pdfObserver.disconnect();
      pdfObserver = null;
    }
    if (pdfLoadingTask) {
      const task = pdfLoadingTask;
      pdfLoadingTask = null;
      try {
        task.destroy();
      } catch (err) {
        /* already destroyed */
      }
    }
  }

  async function mountPdf(m) {
    const host = $("#pdf-pages");
    const statusEl = $("#pdf-status");
    const viewer = $("#pdf-viewer");
    if (!host || !statusEl || !viewer) return;

    const token = ++pdfToken;
    let rendered = 0;

    try {
      const pdfjs = await import(
        new URL("assets/vendor/pdfjs/pdf.min.mjs", location.href).href
      );
      if (token !== pdfToken) return;

      if (PACKAGED_APP) {
        if (!packagedWorkerUrl) {
          const workerSource = await fetch(
            new URL("assets/vendor/pdfjs/pdf.worker.min.mjs", location.href)
          ).then((res) => res.blob());
          packagedWorkerUrl = URL.createObjectURL(workerSource);
        }
        pdfjs.GlobalWorkerOptions.workerSrc = packagedWorkerUrl;
      } else {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "assets/vendor/pdfjs/pdf.worker.min.mjs",
          location.href
        ).href;
      }

      const task = pdfjs.getDocument({ url: m.file });
      pdfLoadingTask = task;
      const doc = await task.promise;
      if (token !== pdfToken) return;

      statusEl.textContent = "Loading " + plural(doc.numPages, "page") + "\u2026";

      const shells = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        if (token !== pdfToken) return;
        const vp = page.getViewport({ scale: 1 });
        const shell = document.createElement("div");
        shell.className = "pdf-page-shell";
        shell.dataset.page = String(i);
        shell.style.aspectRatio = vp.width + " / " + vp.height;
        host.appendChild(shell);
        shells.push(shell);
      }

      statusEl.textContent = plural(doc.numPages, "page");

      let chain = Promise.resolve();
      const queue = (shell) => {
        chain = chain
          .then(async () => {
            if (token !== pdfToken) return;
            const page = await doc.getPage(Number(shell.dataset.page));
            if (token !== pdfToken) return;

            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            const cssWidth = Math.max(260, shell.clientWidth);
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: cssWidth / base.width });

            const canvas = document.createElement("canvas");
            canvas.className = "pdf-page-canvas";
            canvas.width = Math.floor(viewport.width * ratio);
            canvas.height = Math.floor(viewport.height * ratio);
            shell.style.aspectRatio = "";
            shell.appendChild(canvas);

            await page.render({
              canvasContext: canvas.getContext("2d", { alpha: false }),
              viewport: viewport,
              transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null,
            }).promise;

            if (token !== pdfToken) return;
            shell.classList.add("rendered");
            rendered++;
            statusEl.textContent =
              rendered + " of " + doc.numPages + " pages ready";
          })
          .catch(() => {
            /* one page failing should not stop the rest */
          });
      };

      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              obs.unobserve(entry.target);
              queue(entry.target);
            }
          });
        },
        { root: viewer, rootMargin: "900px 0px" }
      );
      pdfObserver = obs;
      shells.forEach((shell) => obs.observe(shell));
    } catch (err) {
      if (token !== pdfToken) return;
      statusEl.textContent = "Preview unavailable";
      host.innerHTML =
        '<div class="pdf-viewer-error"><p>The in-app preview could not load this PDF. ' +
        "You can still download it.</p>" +
        '<a class="btn-primary" href="' +
        esc(m.file) +
        '" download>' +
        icon("download", 15) +
        " <span>Download PDF</span></a></div>";
    }
  }

  function closeReader() {
    stopPdf();
    readerRoot.innerHTML = "";
    document.body.classList.remove("reader-open");
    if (readerFromApp) {
      readerFromApp = false;
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      go("#/home");
      return;
    }
    go("#/library");
  }

  function openMaterial(id) {
    if (!materialById(id)) return;
    readerFromApp = true;
    savedScroll = window.scrollY;
    location.hash = "#/material/" + id;
  }

  /* ---------- chrome ---------- */

  function crumbsFor(route) {
    const home = { label: "StudySpace", route: "#/home" };
    switch (route.page) {
      case "home":
        return [home, { label: "Home" }];
      case "folders":
        return [home, { label: "Folders" }];
      case "folder": {
        const meta = folderMeta(route.param);
        return [
          home,
          { label: "Folders", route: "#/folders" },
          { label: meta ? meta.label : "Folder" },
        ];
      }
      case "library":
        return [home, { label: "All Materials" }];
      case "subject": {
        const s = subjectByKey(route.param);
        return [
          home,
          { label: "All Materials", route: "#/library" },
          { label: s ? s.name : "Subject" },
        ];
      }
      case "bookmarks":
        return [home, { label: "Bookmarks" }];
      case "material": {
        const m = materialById(route.param);
        return [home, { label: m ? m.title : "Reader" }];
      }
      default:
        return [home, { label: "Not found" }];
    }
  }

  function renderCrumbs(route) {
    const parts = crumbsFor(route);
    crumbsEl.innerHTML = parts
      .map((p, index) => {
        const last = index === parts.length - 1;
        if (last) return "<strong>" + esc(p.label) + "</strong>";
        return (
          '<span><button class="crumb-link" data-route="' +
          p.route +
          '" style="background:none;border:0;padding:0;color:inherit;font-size:inherit;font-family:inherit">' +
          esc(p.label) +
          "</button></span>" +
          icon("chevronRight", 14)
        );
      })
      .join("");
  }

  function updateResults() {
    const region = $("#library-results");
    if (!region) return;
    const subjectKey = currentRoute.page === "subject" ? currentRoute.param : null;
    let items;
    if (subjectKey) {
      items = MATERIALS.filter((m) => m.subjectKey === subjectKey)
        .filter((m) => collectionMatches(m, filters.collection))
        .sort((a, b) => {
          const ay = Number(a.year) || 0;
          const by = Number(b.year) || 0;
          if (ay !== by) return by - ay;
          const at = a.tier ? TIERS.findIndex((t) => t.id === a.tier) : 9;
          const bt = b.tier ? TIERS.findIndex((t) => t.id === b.tier) : 9;
          if (at !== bt) return at - bt;
          return 0;
        });
    } else {
      items = libraryItems();
    }
    region.innerHTML = materialsMarkup(items, layout);
    const countEl = $("#library-count-value");
    if (countEl) countEl.textContent = String(items.length);
    const countLabel = $("#library-count-label");
    if (countLabel) {
      countLabel.textContent = items.length === 1 ? "material" : "materials";
    }
    document.querySelectorAll("[data-view]").forEach((btn) => {
      const active = btn.getAttribute("data-view") === layout;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  /* ---------- render ---------- */

  function render() {
    const route = parseRoute();
    currentRoute = route;

    if (route.page === "material") {
      renderCrumbs(route);
      setActiveNav(route);
      renderReader(route.param);
      return;
    }

    readerRoot.innerHTML = "";
    document.body.classList.remove("reader-open");
    stopPdf();

    let html = "";
    if (route.page === "home") html = viewHome();
    else if (route.page === "folders") html = viewFolders();
    else if (route.page === "folder") html = viewFolder(route.param);
    else if (route.page === "library") html = viewLibrary();
    else if (route.page === "subject") html = viewSubject(route.param);
    else if (route.page === "bookmarks") html = viewBookmarks();

    if (!html) {
      html =
        '<section class="view library-view"><div class="empty-state">' +
        icon("fileText", 34) +
        "<h3>Page not found</h3><p>That folder or subject does not exist.</p>" +
        '<div style="margin-top:18px"><button class="btn-primary" data-route="#/home">Back home' +
        icon("arrowRight", 15) +
        "</button></div></div></section>";
    }

    view.innerHTML = html;
    renderCrumbs(route);
    setActiveNav(route);
    applyTheme(currentTheme());
    closeMenu();

    if (savedScroll != null) {
      const target = savedScroll;
      savedScroll = null;
      requestAnimationFrame(() => window.scrollTo(0, target));
    } else {
      window.scrollTo(0, 0);
    }
  }

  /* ---------- actions ---------- */

  function toggleBookmark(id) {
    const ids = getBookmarks();
    const index = ids.indexOf(id);
    let added;
    if (index === -1) {
      ids.unshift(id);
      added = true;
    } else {
      ids.splice(index, 1);
      added = false;
    }
    writeStore(STORE.bookmarks, ids);

    document.querySelectorAll('[data-bookmark="' + id + '"]').forEach((btn) => {
      btn.classList.toggle("active", added);
      btn.setAttribute("aria-pressed", String(added));
      btn.setAttribute(
        "aria-label",
        added ? "Remove bookmark" : "Bookmark this material"
      );
      const label = btn.querySelector("span");
      if (label && btn.classList.contains("bookmark-btn")) {
        label.textContent = added ? "Saved" : "Save";
      }
    });

    showToast(added ? "Added to your bookmarks" : "Removed from bookmarks");

    if (currentRoute.page === "bookmarks") {
      view.innerHTML = viewBookmarks();
      renderCrumbs(currentRoute);
      setActiveNav(currentRoute);
      applyTheme(currentTheme());
    }
  }

  /* ---------- events ---------- */

  document.addEventListener("click", (event) => {
    const downloadLink = event.target.closest('a[href$=".pdf"]');
    if (downloadLink && PACKAGED_APP) {
      event.preventDefault();
      const bridge = window.StudySpaceApp;
      if (bridge && typeof bridge.savePdf === "function") {
        bridge.savePdf(downloadLink.getAttribute("href"));
      }
      return;
    }

    const routeBtn = event.target.closest("[data-route]");
    if (routeBtn) {
      event.preventDefault();
      const route = routeBtn.getAttribute("data-route");
      closeMenu();
      go(route);
      return;
    }

    const openBtn = event.target.closest("[data-open]");
    if (openBtn) {
      event.preventDefault();
      openMaterial(openBtn.getAttribute("data-open"));
      return;
    }

    const bookmarkBtn = event.target.closest("[data-bookmark]");
    if (bookmarkBtn) {
      event.preventDefault();
      toggleBookmark(bookmarkBtn.getAttribute("data-bookmark"));
      return;
    }

    const themeBtn = event.target.closest("#theme-btn, [data-theme-toggle]");
    if (themeBtn) {
      toggleTheme();
      return;
    }

    if (event.target.closest("[data-close-reader]")) {
      closeReader();
      return;
    }

    const viewBtn = event.target.closest("[data-view]");
    if (viewBtn) {
      layout = viewBtn.getAttribute("data-view") === "list" ? "list" : "grid";
      writeStore(STORE.view, layout);
      updateResults();
      return;
    }

    if (event.target.closest("#mobile-menu")) {
      openMenu();
      return;
    }

    if (event.target.closest("#close-menu") || event.target.id === "scrim") {
      closeMenu();
      return;
    }
  });

  document.addEventListener("change", (event) => {
    const select = event.target.closest("[data-filter]");
    if (!select) return;
    const key = select.getAttribute("data-filter");
    filters[key] = select.value;
    updateResults();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && currentRoute.page === "material") {
      closeReader();
    }
  });

  window.addEventListener("hashchange", render);

  /* ---------- boot ---------- */

  buildSubjectNav();
  applyTheme(currentTheme());
  if (!location.hash) {
    location.replace("#/home");
  } else {
    render();
  }
})();
