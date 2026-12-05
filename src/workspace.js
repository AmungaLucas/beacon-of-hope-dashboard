/* Beacon Studio presentation. API routes and session keys stay compatible. */
const UI = window.DrevantaUI;
let focusMainAfterDrawer = false;
const ICONS = {
  beacon:
    "m9 21 1.6-10h2.8L15 21M8 21h8M9 6h6v5H9zM12 2v2M3 6l3 1M18 7l3-1M3 12l3-2M18 10l3 2",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  book: "M12 5C9 3 6 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15",
  play: "M4 3h16v18H4zM10 8l6 4-6 4z",
  users:
    "M16 21v-3a6 6 0 0 0-12 0v3M7 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0M17 4a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 5",
  heart:
    "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z",
  spark:
    "m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7zM20 2v4M18 4h4",
  message:
    "M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.8L3 21l1.8-5A9 9 0 1 1 21 11zM8 9h8M8 13h5",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2",
  shield: "m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6zM8 12l3 3 5-6",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M16 16l5 5",
  plus: "M12 5v14M5 12h14",
  close: "m6 6 12 12M6 18 18 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5",
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10z",
  palette:
    "M12 3a9 9 0 0 0 0 18c2 0 3-1 2-3s0-3 2-3h2c5 0 4-12-6-12zM7 9h.01M11 6h.01M16 8h.01M6 14h.01",
  exit: "M9 3H4v18h5M9 12h12M17 8l4 4-4 4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  chevron: "m9 5 7 7-7 7",
  file: "M14 2H4v20h16V8zM14 2v6h6M8 12h8M8 16h6",
  leaf: "M20 3C7 1 1 8 6 16c8 5 15-1 14-13zM3 21 15 9",
};
const icon = (name) =>
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  (ICONS[name] || ICONS.book) +
  '"/></svg>';
const initials = (name) =>
  String(name || "B")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
const chip = (status) =>
  '<span class="chip ' +
  ([
    "published",
    "review",
    "draft",
    "success",
    "pending",
    "failed",
    "reversed",
    "queued",
    "sent",
  ].includes(status)
    ? status
    : "") +
  '">' +
  esc(status === "review" ? "In review" : status) +
  "</span>";
const refText = (r) =>
  (BOOKS[(r.bookId || 1) - 1] || "") +
  " " +
  r.chapter +
  ":" +
  r.verseStart +
  (r.verseEnd > r.verseStart ? "–" + r.verseEnd : "");
const metric = (label, value, context, name = "book") =>
  '<article class="metric-card"><div class="metric-top"><span class="k">' +
  esc(label) +
  '</span><span class="metric-icon">' +
  icon(name) +
  '</span></div><div class="v">' +
  esc(value) +
  '</div><div class="s">' +
  esc(context) +
  "</div></article>";
const empty = (title, description, name = "book") =>
  '<div class="empty-state">' +
  icon(name) +
  "<h3>" +
  esc(title) +
  "</h3><p>" +
  esc(description) +
  "</p></div>";
let page = "overview",
  devPage = 1,
  hasNext = false,
  deskRows = [],
  deskFilter = "all",
  peopleRows = [],
  insRows = [],
  devSnapshot = "",
  insSnapshot = "",
  confirmation = null,
  rolePerson = null;
const requestVersions = new Map(),
  busyButtons = new WeakSet();
const currentRequest = (key) => {
  const n = (requestVersions.get(key) || 0) + 1;
  requestVersions.set(key, n);
  return () => requestVersions.get(key) === n;
};
function message(id, text, error = false) {
  $(id).textContent = text;
  $(id).style.color = error ? "var(--danger)" : "";
}
function tableState(id, cols, title, description) {
  $(id).querySelector("tbody").innerHTML =
    '<tr><td colspan="' +
    cols +
    '">' +
    empty(title, description) +
    "</td></tr>";
}
function loadingTable(id, cols) {
  $(id).setAttribute("aria-busy", "true");
  $(id).querySelector("tbody").innerHTML =
    '<tr><td colspan="' +
    cols +
    '"><span class="skeleton" aria-hidden="true"></span><span class="sr-only">Loading…</span></td></tr>';
}
async function api(path, options = {}) {
  const session = token;
  let res;
  try {
    res = await fetch("/api/v1" + path, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + session,
        ...options.headers,
      },
      signal: options.signal || AbortSignal.timeout(90000),
    });
  } catch {
    throw new Error(
      "Could not reach your workspace. Check your connection and try again.",
    );
  }
  if (session !== token && !path.startsWith("/auth/")) throw new Error("auth");
  if (res.status === 401 && !path.startsWith("/auth/")) {
    showLogin("Your session has expired. Please sign in again.");
    throw new Error("auth");
  }
  if (res.status === 204) return {};
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(
      "The server returned an unreadable response. Please try again.",
    );
  }
  if (!res.ok)
    throw new Error(
      body.error ||
        "The request could not be completed (HTTP " + res.status + ").",
    );
  return body;
}
async function withBusy(button, label, fn) {
  if (!button || button.disabled || busyButtons.has(button)) return;
  busyButtons.add(button);
  UI.setBusy(button, true, label);
  try {
    return await fn();
  } finally {
    busyButtons.delete(button);
    UI.setBusy(button, false);
  }
}
function confirmChange(title, description, label = "Confirm") {
  if (confirmation) return Promise.resolve(false);
  $("confirmTitle").textContent = title;
  $("confirmDescription").textContent = description;
  $("confirmProceed").textContent = label;
  return new Promise((resolve) => {
    confirmation = resolve;
    if (!UI.showDialog($("confirmDialog"))) {
      confirmation = null;
      resolve(false);
    }
  });
}
function insPayload() {
  const out = {};
  for (const f of [
    "title",
    "titleSw",
    "description",
    "descriptionSw",
    "category",
    "url",
  ])
    out[f] = $("ins_" + f).value;
  out.url = out.url.trim();
  return out;
}
function dirty(kind) {
  return (
    $(kind === "dev" ? "devEditor" : "insEditor").style.display !== "none" &&
    JSON.stringify(kind === "dev" ? devFormPayload() : insPayload()) !==
      (kind === "dev" ? devSnapshot : insSnapshot)
  );
}
async function closeEditor(kind) {
  if (
    dirty(kind) &&
    !(await confirmChange(
      "Leave this draft?",
      "Your unsaved changes will be discarded.",
      "Discard changes",
    ))
  )
    return;
  $(kind === "dev" ? "devEditor" : "insEditor").style.display = "none";
  $("devList").style.display = "";
  $(kind === "dev" ? "devNew" : "insNew").focus();
}
async function newDraft(kind) {
  if (
    dirty(kind) &&
    !(await confirmChange(
      "Start a new draft?",
      "Your unsaved changes will be discarded.",
      "Discard changes",
    ))
  )
    return;
  if (kind === "dev") {
    await activate("devotions");
    if (page === "devotions") openDevEditor(null);
  } else openInsEditor(null);
}
function setDrawer(open) {
  const dialog = $("navigationDrawer");
  $("menuBtn").setAttribute("aria-expanded", String(open));
  if (open && innerWidth <= 950) {
    dialog.append($("sidebar"));
    UI.showDialog(dialog, $("menuBtn"));
    $("drawerClose").focus();
  } else if (dialog.open) dialog.close();
}
function buildNav() {
  const groups = [
    [
      "WORKSPACE",
      [
        ["overview", "grid", "Overview"],
        ["devotions", "book", "Devotionals"],
        ["inspirations", "play", "Inspirations"],
        ["thoughts", "message", "Verse thoughts"],
      ],
    ],
    [
      "MINISTRY",
      [
        ["people", "users", "People & permissions"],
        ["finances", "heart", "Giving & finances"],
        ["broadcasts", "message", "WhatsApp"],
      ],
    ],
    [
      "MANAGEMENT",
      [
        ["ai", "spark", "AI access & plans"],
        ["audit", "clock", "Activity & audit"],
      ],
    ],
  ];
  $("nav").innerHTML = groups
    .map(([label, items]) => {
      const rows = items.filter(
        ([id]) => isAdmin() || ["devotions", "inspirations", "thoughts"].includes(id),
      );
      return rows.length
        ? '<span class="nav-heading">' +
            label +
            "</span>" +
            rows
              .map(
                ([id, i, name]) =>
                  '<button class="nav-item" data-tab="' +
                  id +
                  '">' +
                  icon(i) +
                  "<span>" +
                  name +
                  '</span><span class="nav-count" id="count-' +
                  id +
                  '" hidden></span></button>',
              )
              .join("")
        : "";
    })
    .join("");
}
function showDash() {
  if (!["admin", "editor"].includes(me?.role)) {
    showLogin("This account is not part of the editorial team.");
    return;
  }
  $("login").style.display = "none";
  $("dash").style.display = "";
  document.body.classList.add("authed");
  setDrawer(false);
  $("whoami").innerHTML =
    "<b>" +
    esc(me.name) +
    "</b>" +
    esc(me.email || "") +
    (isAdmin() ? " · Administrator" : " · Editor");
  $("headerAvatar").textContent = initials(me.name);
  $("welcomeLabel").textContent =
    "WELCOME BACK, " + String(me.name).split(" ")[0].toUpperCase();
  document
    .querySelectorAll(".adminOnly,.adminWrap,.adminWrap2")
    .forEach((el) => (el.style.display = isAdmin() ? "" : "none"));
  buildNav();
  let restore = null;
  try {
    restore = localStorage.getItem("boh-studio-tab");
  } catch {}
  const fallback = isAdmin() ? "overview" : "devotions";
  activate(isAdmin() && restore && restore !== "devotions" && restore !== "inspirations" ? restore : fallback);
}
function showLogin(text = "") {
  try {
    localStorage.removeItem("boh-studio-token");
    localStorage.removeItem("boh-studio-me");
  } catch {}
  token = "";
  me = null;
  requestVersions.forEach((n, key) => requestVersions.set(key, n + 1));
  if (waQrTimer) {
    clearInterval(waQrTimer);
    waQrTimer = null;
  }
  $("loginErr").textContent = text;
  $("password").value = "";
  $("password").type = "password";
  $("pwToggle").setAttribute("aria-label", "Show password");
  $("login").style.display = "";
  $("dash").style.display = "none";
  $("devEditor").style.display = "none";
  $("insEditor").style.display = "none";
  document.body.classList.remove("authed");
  setDrawer(false);
  for (const d of document.querySelectorAll("dialog[open]")) d.close("cancel");
  document.title = "Beacon of Hope · Studio";
}
async function activate(id) {
  const names = {
    overview: "Overview",
    devotions: "Devotionals",
    inspirations: "Inspirations",
    thoughts: "Verse thoughts",
    people: "People & permissions",
    finances: "Giving & finances",
    ai: "AI access & plans",
    broadcasts: "WhatsApp",
    audit: "Activity & audit",
  };
  if (!names[id] || (!isAdmin() && !["devotions", "inspirations", "thoughts"].includes(id)))
    return;
  if (
    page !== id &&
    (dirty("dev") || dirty("ins")) &&
    !(await confirmChange(
      "Leave this draft?",
      "Your unsaved changes will be discarded.",
      "Discard changes",
    ))
  )
    return;
  if (page !== id) {
    $("devEditor").style.display = "none";
    $("insEditor").style.display = "none";
    $("devList").style.display = "";
  }
  page = id;
  try {
    localStorage.setItem("boh-studio-tab", id);
  } catch {}
  document
    .querySelectorAll(".sec")
    .forEach((el) => (el.style.display = el.id === "sec-" + id ? "" : "none"));
  document.querySelectorAll("#nav button").forEach((b) => {
    const yes = b.dataset.tab === id;
    b.classList.toggle("active", yes);
    if (yes) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  $("breadcrumb").textContent = names[id];
  document.title = names[id] + " · Beacon of Hope Studio";
  if (id !== "broadcasts" && waQrTimer) {
    clearInterval(waQrTimer);
    waQrTimer = null;
  }
  focusMainAfterDrawer = $("navigationDrawer").open;
  setDrawer(false);
  window.scrollTo({ top: 0 });
  $("workspaceMain").focus({ preventScroll: true });
  const loaders = {
    overview: loadOverview,
    devotions: loadDevotions,
    inspirations: loadInspirations,
    people: loadPeople,
    finances: () => loadDonations(true),
    ai: loadAi,
    broadcasts: loadWhatsapp,
    audit: loadAudit,
    thoughts: loadThoughts,
  };
  await loaders[id]();
}
function renderDesk() {
  const rows = deskRows
    .filter((r) => deskFilter === "all" || r.status === deskFilter)
    .slice(0, 4);
  $("recentContent").innerHTML = rows.length
    ? rows
        .map(
          (r) =>
            '<button class="recent-row" data-open-dev="' +
            esc(r.id) +
            '"><span class="row-tile">' +
            icon("file") +
            '</span><span class="row-title"><strong>' +
            esc(r.en?.title || "Untitled devotional") +
            "</strong><small>" +
            esc(refText(r)) +
            " · " +
            esc(r.category || "Daily walk") +
            "</small></span>" +
            chip(r.status) +
            icon("chevron") +
            "</button>",
        )
        .join("")
    : empty(
        deskFilter === "all"
          ? "A little room for something good."
          : "All caught up.",
        "Create a devotional, or explore another status.",
      );
  $("reviewCount").textContent = deskRows.filter(
    (r) => r.status === "review",
  ).length;
  $("deskSummary").textContent = rows.length
    ? "Showing " + rows.length + " recent devotionals"
    : "Your next reflection starts here.";
  const next = deskRows
    .filter(
      (r) =>
        r.publishAt &&
        Date.parse(r.publishAt) > Date.now() &&
        r.status === "published",
    )
    .sort((a, b) => Date.parse(a.publishAt) - Date.parse(b.publishAt))[0];
  $("nextReading").innerHTML = next
    ? '<span class="reading-ref">' +
      esc(refText(next)) +
      '</span><h3 class="reading-heading">' +
      esc(next.en?.title) +
      '</h3><p class="reading-sub">' +
      esc(next.en?.subtitle || "A thoughtful reflection for the day ahead.") +
      "</p>" +
      chip("published") +
      '<div class="reading-meta">' +
      esc(when(next.publishAt)) +
      " · " +
      Number(next.minutes || 5) +
      ' min read</div><button class="btn secondary small" data-open-dev="' +
      esc(next.id) +
      '">Review devotional</button>'
    : '<span class="reading-ref">The next chapter</span><h3 class="reading-heading">A little hope starts with a word.</h3><p class="reading-sub">No upcoming devotional in the latest content. Make space for the next reflection.</p><button class="btn secondary small" data-new-devotion>' +
      icon("plus") +
      "Create a devotional</button>";
}
async function loadOverview() {
  const valid = currentRequest("overview");
  $("workspaceError").hidden = true;
  const endpoints = [
    "/admin/overview",
    "/studio/whatsapp",
    "/studio/devotionals?limit=100",
    "/studio/mood/summary",
    "/studio/journey/summary",
  ];
  const result = await Promise.allSettled(endpoints.map((p) => api(p)));
  if (!valid() || page !== "overview" || !me) return;
  const get = (i) =>
    result[i].status === "fulfilled" ? result[i].value : null;
  const ov = get(0),
    wa = get(1),
    content = get(2),
    mood = get(3),
    journey = get(4);
  $("cards").innerHTML = ov
    ? metric(
        "Your community",
        ov.content.users,
        "People sharing the journey",
        "users",
      ) +
      metric(
        "Devotionals",
        ov.content.devotionals,
        ov.content.inspirations + " curated inspirations",
        "book",
      ) +
      metric(
        "Giving · 7 days",
        kes(confirmedGivingShillings(ov)),
        ov.donations.last7days.count + " confirmed gifts",
        "heart",
      ) +
      metric(
        "Journeys · 7 days",
        journey ? journey.completions7 : "—",
        journey
          ? journey.activeStreaks + " live streaks"
          : "Insights unavailable",
        "leaf",
      )
    : empty("Overview unavailable", "Please refresh to try again.");
  if (ov)
    for (const [id, n] of [
      ["devotions", ov.content.devotionals],
      ["people", ov.content.users],
    ]) {
      const el = $("count-" + id);
      if (el) {
        el.hidden = false;
        el.textContent = n;
      }
    }
  if (content) {
    deskRows = content.items;
    renderDesk();
  } else {
    $("recentContent").innerHTML = empty(
      "Content unavailable",
      "Please refresh to try again.",
    );
    $("nextReading").innerHTML = empty(
      "Not available right now",
      "Your saved content has not changed.",
    );
  }
  if (mood) {
    $("moodHint").textContent =
      mood.total7 + " check-ins · " + mood.total30 + " over 30 days";
    const max = Math.max(1, ...mood.byMood.map((r) => Number(r.count)));
    $("moodVisual").innerHTML = mood.byMood.length
      ? mood.byMood
          .map(
            (r) =>
              '<div class="mood-row"><span class="mood-label">' +
              esc(r.mood) +
              '</span><span class="mood-track"><span style="width:' +
              Math.round((Number(r.count) * 100) / max) +
              '%"></span></span><span class="mood-count">' +
              Number(r.count) +
              "</span></div>",
          )
          .join("")
      : empty(
          "A quiet beginning",
          "Anonymous check-ins will appear here.",
          "heart",
        );
    $("moodTable").querySelector("tbody").innerHTML = mood.byMood
      .map(
        (r) =>
          "<tr><td>" +
          esc(r.mood) +
          "</td><td>" +
          Number(r.count) +
          "</td><td>" +
          Math.round((Number(r.count) * 100) / Math.max(1, mood.total7)) +
          "%</td></tr>",
      )
      .join("");
  } else
    $("moodVisual").innerHTML = empty(
      "Insights unavailable",
      "Anonymous totals could not be loaded.",
      "heart",
    );
  if (journey) {
    const days = Array.from({ length: 7 }, (_, i) =>
      new Date(Date.now() + 3 * 3600000 - (6 - i) * 86400000)
        .toISOString()
        .slice(0, 10),
    );
    const rows = days.map((date) => ({
        date,
        count: Number(journey.perDay.find((r) => r.date === date)?.count || 0),
      })),
      max = Math.max(1, ...rows.map((r) => r.count));
    $("journeyHint").textContent =
      journey.activeStreaks +
      " live streaks · " +
      journey.completersTotal +
      " members have journeyed";
    $("journeyVisual").innerHTML =
      '<div class="journey-summary"><strong>' +
      Number(journey.completions7) +
      '</strong><span>journeys completed this week</span></div><div class="bar-chart">' +
      rows
        .map(
          (r) =>
            '<div class="chart-column"><div class="chart-track"><span class="chart-bar" style="height:' +
            Math.max(2, Math.round((r.count * 100) / max)) +
            '%"><span>' +
            r.count +
            "</span></span></div><span>" +
            new Date(r.date + "T12:00:00Z").toLocaleDateString("en", {
              weekday: "short",
            }) +
            "</span></div>",
        )
        .join("") +
      "</div>";
    $("journeyTable").querySelector("tbody").innerHTML = rows
      .map(
        (r) =>
          "<tr><td>" +
          r.date +
          "</td><td>" +
          r.count +
          "</td><td>" +
          Math.round((r.count * 100) / Math.max(1, journey.completions7)) +
          "%</td></tr>",
      )
      .join("");
    $("journeyFoot").textContent =
      journey.completions30 +
      " completed journeys over 30 days. Individual stories stay private.";
  } else
    $("journeyVisual").innerHTML = empty(
      "Insights unavailable",
      "Anonymous totals could not be loaded.",
      "leaf",
    );
  $("connectionLabel").textContent = ov
    ? "Updated just now" +
      (wa
        ? " · WhatsApp " + (wa.configured ? "configured" : "not configured")
        : "")
    : "Some information could not be loaded";
  if (!ov || !content) {
    $("workspaceError").hidden = false;
    $("workspaceError").textContent =
      "Some information is unavailable. Refresh to try again.";
  }
}
async function loadDevotions() {
  const valid = currentRequest("devotions");
  loadingTable("devTable", 5);
  message("devMsg", "");
  try {
    const data = await api(
      "/studio/devotionals?limit=10&page=" +
        devPage +
        "&status=" +
        encodeURIComponent($("devStatus").value) +
        "&q=" +
        encodeURIComponent($("devQ").value.trim()),
    );
    if (!valid()) return;
    hasNext = Boolean(data.hasMore);
    $("devTable").querySelector("tbody").innerHTML =
      data.items
        .map(
          (r) =>
            "<tr><td><strong>" +
            esc(r.en?.title || r.sw?.title || "Untitled devotional") +
            '</strong><div class="reason">' +
            esc(refText(r)) +
            " · " +
            esc(r.category || "Daily walk") +
            "</div></td><td>" +
            chip(r.status) +
            "</td><td>" +
            esc(when(r.publishAt)) +
            "</td><td>" +
            esc(when(r.updatedAt)) +
            '</td><td><button class="mini" data-edit="' +
            esc(r.id) +
            '" aria-label="Open ' +
            esc(r.en?.title || "devotional") +
            '">Open</button></td></tr>',
        )
        .join("") ||
      '<tr><td colspan="5">' +
        empty(
          $("devQ").value || $("devStatus").value
            ? "No matches"
            : "Your library starts here.",
          "Try another search, or create a devotional.",
        ) +
        "</td></tr>";
    $("devRange").textContent =
      "Showing " +
      (data.items.length ? (devPage - 1) * 10 + 1 : 0) +
      "–" +
      ((devPage - 1) * 10 + data.items.length) +
      " of " +
      data.total +
      " devotionals";
    $("devPageLabel").textContent = "Page " + devPage;
    $("devPrev").disabled = devPage === 1;
    $("devNext").disabled = !hasNext;
  } catch (e) {
    if (e.message !== "auth") {
      tableState(
        "devTable",
        5,
        "Could not load devotionals",
        "Use Refresh to try again. Your filters are preserved.",
      );
      message("devMsg", e.message, true);
    }
  } finally {
    if (valid()) $("devTable").removeAttribute("aria-busy");
  }
}
function openDevEditor(row) {
  devRow = row || null;
  devEditingId = row?.id || null;
  devPendingSw = null;
  devFormFrom(row);
  $("devEditorTitle").textContent = row ? "Edit devotional" : "New devotional";
  $("devState").textContent = row ? "Status: " + row.status : "Not saved yet";
  $("devPublishAt").value = row?.publishAt
    ? localEAT(row.publishAt)
    : defaultPublishAt();
  $("devErr").textContent = "";
  devSnapshot = JSON.stringify(devFormPayload());
  UI.refreshSelect($("devBook"));
  $("devList").style.display = "none";
  $("devEditor").style.display = "";
  $("devEditor").scrollIntoView({ block: "start" });
  $("en_title").focus({ preventScroll: true });
}
async function devGenerate() {
  if (
    ($("en_title").value || $("en_reflection").value) &&
    !(await confirmChange(
      "Generate a new draft?",
      "The text in this editor will be replaced. Your saved version stays intact until you save again.",
      "Generate draft",
    ))
  )
    return;
  $("devErr").textContent = "";
  await withBusy($("devGenerate"), "Writing…", async () => {
    try {
      const form = devFormPayload(),
        data = await api("/studio/devotionals/generate", {
          method: "POST",
          body: JSON.stringify({
            bookId: form.bookId,
            chapter: form.chapter,
            verseStart: form.verseStart,
            verseEnd: form.verseEnd,
            category: form.category,
            theme: $("devTheme").value,
          }),
        });
      for (const f of [
        "title",
        "subtitle",
        "reflection",
        "application",
        "prayer",
        "question",
      ])
        $("en_" + f).value = data.draft.en?.[f] || "";
      devPendingSw = data.draft.sw || null;
      $("devState").textContent =
        "AI draft ready · review every line before saving";
    } catch (e) {
      if (e.message !== "auth") $("devErr").textContent = e.message;
    }
  });
}
async function devSave() {
  $("devErr").textContent = "";
  await withBusy($("devSave"), "Saving…", async () => {
    try {
      const payload = devFormPayload();
      if (!payload.en.title.trim())
        throw new Error("Give the devotional a title before saving.");
      const row = await api(
        "/studio/devotionals" +
          (devEditingId ? "/" + encodeURIComponent(devEditingId) : ""),
        {
          method: devEditingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );
      devEditingId = row.id;
      devRow = row;
      devSnapshot = JSON.stringify(devFormPayload());
      $("devState").textContent = "Saved just now · " + (row.status || "draft");
      UI.toast("Your devotional has been saved.", "success");
      await loadDevotions();
    } catch (e) {
      if (e.message !== "auth") $("devErr").textContent = e.message;
    }
  });
}
async function previewWhatsappPublish(path, publishAt, label) {
  const plan = await api(path + "/whatsapp-plan?publishAt=" + encodeURIComponent(publishAt));
  const recipients = plan.items.map((item) => item.name + " · " + when(item.deliveryAt));
  const description = [
    "Publication · " + when(publishAt) + " EAT",
    "",
    recipients.length ? "WhatsApp deliveries (EAT)" : "No eligible active WhatsApp groups.",
    ...recipients,
  ].join("\n");
  return await confirmChange("Publish this " + label + "?", description, "Publish " + label)
    ? plan.token
    : null;
}
async function devAction(kind) {
  $("devErr").textContent = "";
  if (!devEditingId) {
    $("devErr").textContent = "Save the draft first.";
    return;
  }
  if (dirty("dev")) {
    $("devErr").textContent =
      "Save your changes before changing publication status.";
    return;
  }
  let publishAt;
  let whatsappPlanToken;
  try {
    if (kind === "publish") {
      publishAt = isoEAT($("devPublishAt").value);
      whatsappPlanToken = await previewWhatsappPublish(
        "/studio/devotionals/" + encodeURIComponent(devEditingId), publishAt, "devotional",
      );
    }
  } catch (e) {
    $("devErr").textContent = e.message;
    return;
  }
  if (kind === "publish" && !whatsappPlanToken) return;
  if (
    kind === "unpublish" &&
    !(await confirmChange(
      "Return to draft?",
      "This devotional will leave the published feed.",
      "Return to draft",
    ))
  )
    return;
  await withBusy(
    $(
      { submit: "devSubmit", publish: "devPublish", unpublish: "devUnpublish" }[
        kind
      ],
    ),
    "Saving…",
    async () => {
      try {
        await api(
          "/studio/devotionals/" +
            encodeURIComponent(devEditingId) +
            "/" +
            kind,
          {
            method: "POST",
            body: JSON.stringify(publishAt ? { publishAt, whatsappPlanToken } : {}),
          },
        );
        devRow = await api(
          "/studio/devotionals/" + encodeURIComponent(devEditingId),
        );
        devSnapshot = JSON.stringify(devFormPayload());
        $("devState").textContent = "Status: " + devRow.status;
        UI.toast("Devotional updated.", "success");
        await loadDevotions();
      } catch (e) {
        if (e.message !== "auth") $("devErr").textContent = e.message;
      }
    },
  );
}
async function loadInspirations() {
  loadingTable("insTable", 5);
  try {
    const data = await api("/studio/inspirations?limit=100");
    insRows = data.items;
    window.__insRows = Object.fromEntries(data.items.map((r) => [r.id, r]));
    renderInspirations();
  } catch (e) {
    if (e.message !== "auth") {
      tableState(
        "insTable",
        5,
        "Could not load inspirations",
        "Try opening this page again.",
      );
      message("insMsg", e.message, true);
    }
  } finally {
    $("insTable").removeAttribute("aria-busy");
  }
}
function renderInspirations() {
  const q = $("insSearch").value.toLowerCase(),
    rows = insRows.filter((r) =>
      ((r.title || "") + " " + r.category).toLowerCase().includes(q),
    );
  $("insTable").querySelector("tbody").innerHTML =
    rows
      .map(
        (r) =>
          "<tr><td><strong>" +
          esc(r.title || r.titleSw) +
          '</strong><div class="reason">' +
          esc(r.category || "Encouragement") +
          "</div></td><td>" +
          chip(r.status) +
          "</td><td>" +
          esc(when(r.publishAt)) +
          '</td><td><a href="' +
          esc(safeVideoUrl(r.url)) +
          '" target="_blank" rel="noopener noreferrer">View on TikTok</a></td><td><button class="mini" data-insedit="' +
          esc(r.id) +
          '">Open</button></td></tr>',
      )
      .join("") ||
    '<tr><td colspan="5">' +
      empty(
        q ? "No matches" : "A little encouragement goes a long way.",
        "Add a public TikTok video to begin.",
        "play",
      ) +
      "</td></tr>";
}
function openInsEditor(row) {
  insRow = row || null;
  insEditingId = row?.id || null;
  for (const f of [
    "title",
    "titleSw",
    "description",
    "descriptionSw",
    "url",
    "category",
  ])
    $("ins_" + f).value = row?.[f] || "";
  $("insEditorTitle").textContent = row
    ? "Edit inspiration"
    : "New inspiration";
  $("insState").textContent = row ? "Status: " + row.status : "Not saved yet";
  $("insPublishAt").value = row?.publishAt
    ? localEAT(row.publishAt)
    : defaultPublishAt();
  $("insErr").textContent = "";
  insSnapshot = JSON.stringify(insPayload());
  $("insEditor").style.display = "";
  $("insEditor").scrollIntoView({ block: "start" });
  $("ins_title").focus();
}
async function insSave() {
  $("insErr").textContent = "";
  await withBusy($("insSave"), "Saving…", async () => {
    try {
      const payload = insPayload();
      if (!payload.title.trim())
        throw new Error("Give the inspiration a title.");
      if (safeVideoUrl(payload.url) === "#")
        throw new Error("Enter a valid HTTPS TikTok video URL.");
      const row = await api(
        "/studio/inspirations" +
          (insEditingId ? "/" + encodeURIComponent(insEditingId) : ""),
        {
          method: insEditingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );
      insEditingId = row.id;
      insRow = row;
      insSnapshot = JSON.stringify(payload);
      $("insState").textContent = "Saved just now";
      UI.toast("Inspiration saved.", "success");
      await loadInspirations();
    } catch (e) {
      if (e.message !== "auth") $("insErr").textContent = e.message;
    }
  });
}
async function insAction(kind) {
  if (!insEditingId) {
    $("insErr").textContent = "Save the draft first.";
    return;
  }
  if (kind !== "delete" && dirty("ins")) {
    $("insErr").textContent =
      "Save your changes before changing publication status.";
    return;
  }
  let publishAt;
  let whatsappPlanToken;
  try {
    if (kind === "publish") {
      publishAt = isoEAT($("insPublishAt").value);
      whatsappPlanToken = await previewWhatsappPublish(
        "/studio/inspirations/" + encodeURIComponent(insEditingId), publishAt, "inspiration",
      );
    }
  } catch (e) {
    $("insErr").textContent = e.message;
    return;
  }
  if (kind === "publish" && !whatsappPlanToken) return;
  if (
    ["delete", "unpublish"].includes(kind) &&
    !(await confirmChange(
      kind === "delete" ? "Delete this inspiration?" : "Return to draft?",
      kind === "delete" ? "This permanently removes the inspiration." : "This inspiration will leave the published feed.",
      kind === "delete" ? "Delete inspiration" : "Return to draft",
    ))
  ) return;
  await withBusy(
    $(
      {
        submit: "insSubmit",
        publish: "insPublish",
        unpublish: "insUnpublish",
        delete: "insDelete",
      }[kind],
    ),
    "Saving…",
    async () => {
      try {
        await api(
          "/studio/inspirations/" +
            encodeURIComponent(insEditingId) +
            (kind === "delete" ? "" : "/" + kind),
          {
            method: kind === "delete" ? "DELETE" : "POST",
            ...(kind === "delete"
              ? {}
              : { body: JSON.stringify(publishAt ? { publishAt, whatsappPlanToken } : {}) }),
          },
        );
        if (kind === "delete") {
          $("insEditor").style.display = "none";
          insEditingId = null;
        } else
          $("insState").textContent =
            "Status: " +
            (kind === "publish"
              ? "published"
              : kind === "submit"
                ? "review"
                : "draft");
        UI.toast("Inspiration updated.", "success");
        await loadInspirations();
      } catch (e) {
        if (e.message !== "auth") $("insErr").textContent = e.message;
      }
    },
  );
}
async function loadPeople() {
  loadingTable("peopleTable", 5);
  try {
    peopleRows = (await api("/studio/accounts")).items;
    renderPeople();
  } catch (e) {
    if (e.message !== "auth") {
      tableState(
        "peopleTable",
        5,
        "Could not load people",
        "Try opening this page again.",
      );
      message("peopleMsg", e.message, true);
    }
  } finally {
    $("peopleTable").removeAttribute("aria-busy");
  }
}
function renderPeople() {
  const q = $("peopleSearch").value.toLowerCase(),
    role = $("peopleRole").value,
    rows = peopleRows.filter(
      (r) =>
        (!role || r.role === role) &&
        (r.name + " " + r.email).toLowerCase().includes(q),
    );
  $("peopleTable").querySelector("thead").innerHTML =
    "<tr><th>Member</th><th>Email address</th><th>Joined</th><th>Role</th><th>Actions</th></tr>";
  $("peopleTable").querySelector("tbody").innerHTML =
    rows
      .map(
        (r) =>
          "<tr><td><strong>" +
          esc(r.name) +
          "</strong></td><td>" +
          esc(r.email) +
          "</td><td>" +
          esc(when(r.createdAt)) +
          '</td><td><span class="pill">' +
          esc(
            { user: "Reader", editor: "Editor", admin: "Administrator" }[
              r.role
            ],
          ) +
          "</span></td><td>" +
          (r.id === me.id
            ? '<span class="pill">You</span>'
            : '<button class="mini" data-role-person="' +
              esc(r.id) +
              '">Manage role</button>') +
          "</td></tr>",
      )
      .join("") ||
    '<tr><td colspan="5">' +
      empty("No matches", "Try another name or role.", "users") +
      "</td></tr>";
}
function openRole(id) {
  rolePerson = peopleRows.find((r) => r.id === id);
  if (!rolePerson) return;
  $("roleTitle").textContent = "Update " + rolePerson.name + "’s role";
  $("roleValue").value = rolePerson.role;
  UI.refreshSelect($("roleValue"));
  $("roleError").textContent = "";
  UI.showDialog($("roleDialog"));
}
async function saveRole() {
  if (!rolePerson || rolePerson.id === me.id) return;
  await withBusy($("roleSave"), "Updating…", async () => {
    try {
      await api(
        "/studio/accounts/" + encodeURIComponent(rolePerson.id) + "/role",
        { method: "PUT", body: JSON.stringify({ role: $("roleValue").value }) },
      );
      $("roleDialog").close();
      UI.toast("Member role updated.", "success");
      await loadPeople();
    } catch (e) {
      if (e.message !== "auth") $("roleError").textContent = e.message;
    }
  });
}
async function loadDonations(reset) {
  const target = reset ? 1 : donPage + 1;
  await withBusy($(reset ? "donRefresh" : "donMore"), "Loading…", async () => {
    try {
      const data = await api(
        "/studio/donations?page=" +
          target +
          "&limit=50&status=" +
          encodeURIComponent($("donStatus").value),
      );
      donPage = target;
      donItems = reset ? data.items : donItems.concat(data.items);
      const t = data.totals || {};
      $("donTotals").innerHTML =
        metric(
          "Confirmed gifts",
          kes(t.success?.amount || 0),
          (t.success?.count || 0) + " successful gifts",
          "heart",
        ) +
        metric(
          "Awaiting confirmation",
          kes(t.pending?.amount || 0),
          (t.pending?.count || 0) + " pending payments",
          "clock",
        ) +
        metric(
          "Not completed",
          kes(t.failed?.amount || 0),
          (t.failed?.count || 0) + " failed payments",
          "file",
        ) +
        metric(
          "Reversed",
          kes(t.reversed?.amount || 0),
          (t.reversed?.count || 0) + " reversed payments",
          "heart",
        );
      $("donTable").querySelector("tbody").innerHTML =
        donItems
          .map(
            (r) =>
              "<tr><td>" +
              esc(when(r.createdAt)) +
              "</td><td><strong>" +
              esc(kes(r.amount)) +
              "</strong></td><td>" +
              esc(r.method === "mpesa" ? "M-Pesa" : "Card") +
              "</td><td>" +
              chip(r.status) +
              (r.failureReason
                ? '<div class="reason">' + esc(r.failureReason) + "</div>"
                : "") +
              "</td><td>" +
              esc(r.email || "Guest giver") +
              '</td><td><span class="mono">' +
              esc(r.reference || "—") +
              "</span></td></tr>",
          )
          .join("") ||
        '<tr><td colspan="6">' +
          empty(
            "No gifts in this view",
            "Try another payment status.",
            "heart",
          ) +
          "</td></tr>";
      $("donPage").textContent =
        "Showing " + donItems.length + " of " + data.total + " gifts";
      $("donMore").dataset.more = String(Boolean(data.hasMore));
    } catch (e) {
      if (e.message !== "auth") message("donPage", e.message, true);
    }
  });
  $("donMore").disabled = $("donMore").dataset.more !== "true";
}
function exportCsv() {
  const rows = donItems.map((r) =>
    [
      r.createdAt,
      r.amount,
      r.currency,
      r.method,
      r.status,
      r.email || "",
      r.reference || "",
    ]
      .map(csvCell)
      .join(","),
  );
  const url = URL.createObjectURL(
    new Blob(
      [
        "\uFEFFcreated_at,amount,currency,method,status,email,reference\r\n" +
          rows.join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    "beacon-loaded-gifts-" + new Date().toISOString().slice(0, 10) + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function loadAi() {
  loadingTable("aiEntTable", 5);
  loadingTable("aiUsageTable", 4);
  try {
    const [usage, ent, accounts] = await Promise.all([
      api("/studio/ai/usage"),
      api("/studio/ai/entitlements"),
      api("/studio/accounts"),
    ]);
    window.__aiEnts = ent.items;
    window.__aiAccounts = accounts.items;
    $("aiEntEmail").innerHTML =
      '<option value="" disabled>Choose a member</option>' +
      accounts.items
        .map(
          (r) =>
            '<option value="' +
            esc(r.email) +
            '">' +
            esc(r.name) +
            " · " +
            esc(r.email) +
            "</option>",
        )
        .join("");
    UI.refreshSelect($("aiEntEmail"));
    $("aiMetrics").innerHTML =
      metric(
        "Active paid access",
        ent.items.filter(
          (r) => r.paidUntil && Date.parse(r.paidUntil) > Date.now(),
        ).length,
        "Current member entitlements",
        "spark",
      ) +
      metric(
        "Access records",
        ent.items.length,
        "Including expired adjustments",
        "users",
      ) +
      metric(
        "Recorded attempts",
        usage.items.reduce((n, r) => n + Number(r.attempts || 0), 0),
        "Total across latest daily records",
        "file",
      ) +
      metric(
        "Members in usage",
        new Set(usage.items.map((r) => r.userId)).size,
        "Members in latest records",
        "heart",
      );
    $("aiUsageTable").querySelector("tbody").innerHTML =
      usage.items
        .map(
          (r) =>
            "<tr><td>" +
            esc(r.day) +
            "</td><td>" +
            esc(r.name) +
            "</td><td>" +
            esc(r.email) +
            "</td><td>" +
            Number(r.attempts) +
            "</td></tr>",
        )
        .join("") ||
      '<tr><td colspan="4">' +
        empty(
          "No usage recorded yet",
          "Daily assistant attempts will appear here.",
          "spark",
        ) +
        "</td></tr>";
    $("aiEntTable").querySelector("tbody").innerHTML =
      ent.items
        .map(
          (r) =>
            "<tr><td><strong>" +
            esc(r.name) +
            "</strong></td><td>" +
            esc(r.email) +
            "</td><td>" +
            esc(when(r.paidUntil)) +
            "</td><td>" +
            esc(r.note || "—") +
            '</td><td><button class="mini" data-access-email="' +
            esc(r.email) +
            '">Manage</button> ' +
            (r.paidUntil
              ? '<button class="mini danger" data-revoke="' +
                esc(r.email) +
                '">Revoke</button>'
              : "") +
            "</td></tr>",
        )
        .join("") ||
      '<tr><td colspan="5">' +
        empty(
          "Support a member’s journey",
          "Use Manage member access to begin.",
          "spark",
        ) +
        "</td></tr>";
  } catch (e) {
    if (e.message !== "auth") {
      message("aiMsg", e.message, true);
      tableState(
        "aiEntTable",
        5,
        "Access records unavailable",
        "Try opening this page again.",
      );
      tableState(
        "aiUsageTable",
        4,
        "Usage unavailable",
        "Try opening this page again.",
      );
    }
  } finally {
    $("aiEntTable").removeAttribute("aria-busy");
    $("aiUsageTable").removeAttribute("aria-busy");
  }
}
function openAccess(email = "") {
  $("aiEntEmail").value = email;
  UI.refreshSelect($("aiEntEmail"));
  $("aiEntNote").value = "";
  $("accessError").textContent = "";
  const row = (window.__aiEnts || []).find((r) => r.email === email);
  $("aiEntUntil").value = localEAT(
    row?.paidUntil && Date.parse(row.paidUntil) > Date.now()
      ? row.paidUntil
      : new Date(Date.now() + 30 * 86400000).toISOString(),
  );
  UI.showDialog($("accessDialog"));
}
async function grantAi() {
  $("accessError").textContent = "";
  await withBusy($("aiEntSave"), "Saving…", async () => {
    try {
      const email = $("aiEntEmail").value.trim().toLowerCase(),
        target = (window.__aiAccounts || []).find(
          (r) => r.email.toLowerCase() === email,
        );
      if (!target) throw new Error("Choose an existing member.");
      const paidUntil = isoEAT($("aiEntUntil").value);
      if (Date.parse(paidUntil) <= Date.now())
        throw new Error("Choose an access expiry in the future.");
      await api("/studio/ai/entitlements/" + encodeURIComponent(target.id), {
        method: "PUT",
        body: JSON.stringify({ paidUntil, note: $("aiEntNote").value.trim() }),
      });
      $("accessDialog").close();
      UI.toast("Member access updated.", "success");
      await loadAi();
    } catch (e) {
      if (e.message !== "auth") $("accessError").textContent = e.message;
    }
  });
}
async function revokeAi(email) {
  const row = (window.__aiEnts || []).find((r) => r.email === email);
  if (!row) return;
  if (
    !(await confirmChange(
      "Revoke paid access?",
      "Paid access for " +
        row.name +
        " will end. The account and free allowance stay intact.",
      "Revoke access",
    ))
  )
    return;
  try {
    await api("/studio/ai/entitlements/" + encodeURIComponent(row.userId), {
      method: "PUT",
      body: JSON.stringify({
        paidUntil: null,
        note: "Revoked by administrator",
      }),
    });
    UI.toast("Paid access revoked.", "success");
    await loadAi();
  } catch (e) {
    if (e.message !== "auth") message("aiMsg", e.message, true);
  }
}
async function waReset() {
  if (
    await confirmChange(
      "Reset the WhatsApp connection?",
      "You will need to pair the ministry number again using a new QR code.",
      "Reset connection",
    )
  )
    await performWaReset();
}
async function waFlush() {
  if (
    await confirmChange(
      "Send queued broadcasts?",
      "The WhatsApp service will attempt delivery to active groups.",
      "Send queued messages",
    )
  )
    await withBusy($("waFlush"), "Sending…", performWaFlush);
}
async function testWhatsappSend(id) {
  const group = (window.__waGroups || []).find((g) => g.id === id);
  if (
    group &&
    (await confirmChange(
      "Send a test message?",
      "A test message will be queued for " + group.name + ".",
      "Queue test message",
    ))
  )
    await performWhatsappSend(id);
}
/* ====== verse thoughts ====== */
function thoughtBookName(id) {
  return (typeof BOOKS !== "undefined" && BOOKS[id - 1]) || "Book " + id;
}
function thoughtRefText(bookId, chapter, verse) {
  return bookName(bookId) + " " + chapter + ":" + verse;
}
function thoughtStat(label, value) {
  return '<div class="stat"><strong>' + esc(String(value)) + "</strong><span>" + esc(label) + "</span></div>";
}
function topList(rows) {
  return rows.length
    ? '<ul class="top-list">' +
        rows
          .map(
            (row) =>
              "<li><span>" + esc(row[0]) + "</span><strong>" + esc(row[1]) + "</strong></li>",
          )
          .join("") +
        "</ul>"
    : '<p class="muted">Nothing yet.</p>';
}
async function loadThoughts() {
  const statsBox = $("thoughtsStats");
  statsBox.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const [stats, queue] = await Promise.all([
      api("/studio/thoughts/stats"),
      api("/studio/thoughts/moderation?filter=queue"),
    ]);
    statsBox.innerHTML = [
      thoughtStat("Contributions", stats.totals.thoughts),
      thoughtStat("Contributors", stats.totals.contributors),
      thoughtStat("Verses discussed", stats.totals.verses),
      thoughtStat("This week", stats.week.thoughts + " by " + stats.week.contributors),
      thoughtStat("Reported", stats.totals.reported),
      thoughtStat("Hidden", stats.totals.hidden),
    ].join("");
    $("thoughtsTop").innerHTML =
      "<div><h3>Top books</h3>" +
      topList(stats.topBooks.map((r) => [thoughtBookName(r.bookId), r.thoughts + " · " + r.contributors])) +
      '</div><div><h3>Top chapters</h3>' +
      topList(stats.topChapters.map((r) => [thoughtBookName(r.bookId) + " " + r.chapter, r.thoughts + " · " + r.contributors])) +
      '</div><div><h3>Top verses</h3>' +
      topList(stats.topVerses.map((r) => [thoughtRefText(r.bookId, r.chapter, r.verse), r.thoughts + " · " + r.contributors])) +
      "</div>";
    $("thoughtsRecent").innerHTML = stats.recent.length
      ? stats.recent
          .map(
            (r) =>
              '<div class="recent-item"><strong>' +
              esc(r.name || "—") +
              '</strong><span class="ref">' +
              esc(thoughtRefText(r.bookId, r.chapter, r.verse)) +
              "</span><p>" +
              esc(String(r.body || "").slice(0, 140)) +
              "</p></div>",
          )
          .join("")
      : '<p class="muted">No contributions yet.</p>';
    renderThoughtsQueue(queue.items);
  } catch (error) {
    statsBox.innerHTML =
      '<p class="muted">Verse thoughts could not load right now. ' + esc(error.message || "") + "</p>";
  }
}
function renderThoughtsQueue(items) {
  const admin = isAdmin();
  $("thoughtsQueue").querySelector("tbody").innerHTML = items.length
    ? items
        .map(
          (r) =>
            "<tr><td>" +
            esc(r.name || "—") +
            '</td><td class="reason">' +
            esc(thoughtRefText(r.bookId, r.chapter, r.verse)) +
            '</td><td class="reason">' +
            esc(String(r.body || "").slice(0, 120)) +
            "</td><td>" +
            esc(r.status) +
            "</td><td>" +
            esc(String(r.reportCount)) +
            "</td><td>" +
            esc(when(r.createdAt)) +
            "</td><td>" +
            (admin
              ? '<button class="btn ghost" data-thought-action="hide" data-id="' +
                r.id +
                '"' +
                (r.status === "hidden" ? " disabled" : "") +
                ">Hide</button> " +
                '<button class="btn ghost" data-thought-action="restore" data-id="' +
                r.id +
                '"' +
                (r.status === "live" ? " disabled" : "") +
                ">Restore</button>"
              : "—") +
            "</td></tr>",
        )
        .join("")
    : '<tr><td colspan="7">Nothing in the queue. The conversation is healthy.</td></tr>';
}
async function loadAudit() {
  loadingTable("auditTable", 5);
  try {
    const data = await api("/studio/audit");
    $("auditTable").querySelector("tbody").innerHTML =
      data.items
        .map(
          (r) =>
            "<tr><td>" +
            esc(when(r.createdAt)) +
            "</td><td>" +
            esc(r.actor) +
            "</td><td><code>" +
            esc(r.action) +
            '</code></td><td class="reason">' +
            esc(r.target || "—") +
            '</td><td class="reason">' +
            esc(JSON.stringify(r.details || "")) +
            "</td></tr>",
        )
        .join("") ||
      '<tr><td colspan="5">' +
        empty(
          "A clear record starts here",
          "Your team’s actions will appear here.",
          "shield",
        ) +
        "</td></tr>";
  } catch (e) {
    if (e.message !== "auth")
      tableState("auditTable", 5, "Activity unavailable", e.message);
  } finally {
    $("auditTable").removeAttribute("aria-busy");
  }
}
function appearance(palette, dark) {
  if (["slate", "sand", "sage", "mauve"].includes(palette))
    document.documentElement.dataset.palette = palette;
  else document.documentElement.removeAttribute("data-palette");
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(
      "boh-studio-appearance",
      JSON.stringify({ palette, dark }),
    );
  } catch {}
  $("themeMode").setAttribute(
    "aria-label",
    dark ? "Switch to light mode" : "Switch to dark mode",
  );
  $("themeMode").innerHTML = icon(dark ? "sun" : "moon");
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(
    document.documentElement,
  )
    .getPropertyValue("--action-fill")
    .trim();
  document
    .querySelectorAll("[data-palette-choice]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.paletteChoice === palette),
      ),
    );
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String((b.dataset.mode === "dark") === dark),
      ),
    );
}
function boot() {
  fillBooks();
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  UI.init();
  $("todayLabel").textContent = new Date().toLocaleDateString("en-GB", {
    timeZone: "Africa/Nairobi",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const palettes = [
    ["original", "Teal & slate", "#0c857b"],
    ["slate", "Slate & charcoal", "#333333"],
    ["sand", "Sand & saddle", "#8b4513"],
    ["sage", "Sage & burgundy", "#65000b"],
    ["mauve", "Mauve meadow", "#677233"],
  ];
  $("paletteChoices").innerHTML = palettes
    .map(
      ([id, name, color]) =>
        '<button class="palette-choice" data-palette-choice="' +
        id +
        '" aria-pressed="false"><span class="swatch" style="background:' +
        color +
        '"></span><span>' +
        name +
        "</span></button>",
    )
    .join("");
  appearance(
    document.documentElement.dataset.palette || "original",
    document.documentElement.classList.contains("dark"),
  );
  const closeProfile = () => {
    $("profileDropdown").hidden = true;
    $("profileBtn").setAttribute("aria-expanded", "false");
  };
  $("profileBtn").addEventListener("click", () => {
    const open = $("profileDropdown").hidden;
    $("profileDropdown").hidden = !open;
    $("profileBtn").setAttribute("aria-expanded", String(open));
  });
  for (const id of ["settingsButton", "loginAppearance"])
    $(id).addEventListener("click", () => {
      closeProfile();
      UI.showDialog($("appearanceDialog"));
    });
  document.addEventListener("click", (event) => {
    if (!$("profile").contains(event.target)) closeProfile();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("profileDropdown").hidden) {
      closeProfile();
      $("profileBtn").focus();
    }
  });
  $("themeMode").addEventListener("click", () =>
    appearance(
      document.documentElement.dataset.palette || "original",
      !document.documentElement.classList.contains("dark"),
    ),
  );
  $("confirmCancel").addEventListener("click", () =>
    $("confirmDialog").close("cancel"),
  );
  $("confirmProceed").addEventListener("click", () =>
    $("confirmDialog").close("confirmed"),
  );
  $("confirmDialog").addEventListener("close", () => {
    const done = confirmation;
    confirmation = null;
    if (done) done($("confirmDialog").returnValue === "confirmed");
  });
  $("drawerClose").addEventListener("click", () => setDrawer(false));
  $("navigationDrawer").addEventListener("close", () => {
    $("desktopSidebar").append($("sidebar"));
    $("menuBtn").setAttribute("aria-expanded", "false");
    if (focusMainAfterDrawer) {
      focusMainAfterDrawer = false;
      $("workspaceMain").focus({ preventScroll: true });
    }
  });
  window.addEventListener("resize", () => {
    if (innerWidth > 950) setDrawer(false);
  });
  document.addEventListener("click", async (e) => {
    const p = e.target.closest("[data-palette-choice]");
    if (p)
      appearance(
        p.dataset.paletteChoice,
        document.documentElement.classList.contains("dark"),
      );
    const m = e.target.closest("[data-mode]");
    if (m)
      appearance(
        document.documentElement.dataset.palette || "original",
        m.dataset.mode === "dark",
      );
    const go = e.target.closest("[data-go]");
    if (go) await activate(go.dataset.go);
    if (e.target.closest("[data-new-devotion]")) await newDraft("dev");
    const dev = e.target.closest("[data-open-dev]");
    if (dev) {
      await activate("devotions");
      if (page === "devotions")
        try {
          openDevEditor(
            await api(
              "/studio/devotionals/" + encodeURIComponent(dev.dataset.openDev),
            ),
          );
        } catch (err) {
          message("devMsg", err.message, true);
        }
    }
    const access = e.target.closest("[data-access-email]");
    if (access) openAccess(access.dataset.accessEmail);
    const member = e.target.closest("[data-role-person]");
    if (member) openRole(member.dataset.rolePerson);
    const brand = e.target.closest(".brand-home");
    if (brand && me) {
      e.preventDefault();
      activate(isAdmin() ? "overview" : "devotions");
    }
  });
  $("globalSearchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    devPage = 1;
    $("devQ").value = $("globalSearch").value;
    await activate("devotions");
  });
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && me) {
      e.preventDefault();
      if (innerWidth > 720) $("globalSearch").focus();
      else {
        activate("devotions");
        $("devQ").focus();
      }
    }
  });
  $("deskTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-desk]");
    if (b) {
      deskFilter = b.dataset.desk;
      document.querySelectorAll("[data-desk]").forEach((x) => {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderDesk();
    }
  });
  $("devPrev").addEventListener("click", () => {
    if (devPage > 1) {
      devPage--;
      loadDevotions();
    }
  });
  $("devNext").addEventListener("click", () => {
    if (hasNext) {
      devPage++;
      loadDevotions();
    }
  });
  $("devStatus").addEventListener("input", () => {
    devPage = 1;
  });
  let searchTimer;
  $("devQ").addEventListener("input", () => {
    devPage = 1;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadDevotions, 300);
  });
  $("insSearch").addEventListener("input", renderInspirations);
  $("peopleSearch").addEventListener("input", renderPeople);
  $("peopleRole").addEventListener("change", renderPeople);
  $("openAccess").addEventListener("click", () => openAccess());
  $("roleSave").addEventListener("click", saveRole);
  document
    .querySelectorAll("#devEditor input,#devEditor textarea,#devEditor select")
    .forEach((el) =>
      el.addEventListener("input", () => {
        $("devState").textContent = "Unsaved changes";
      }),
    );
  window.addEventListener("beforeunload", (e) => {
    if (dirty("dev") || dirty("ins")) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  if (token && me) {
    // Resume silently: a refresh must not flash the sign-in screen. The
    // dashboard renders from the cached session; validation below only
    // corrects it if the token has since expired.
    showDash();
    api("/auth/me")
      .then((user) => {
        me = user;
        localStorage.setItem("boh-studio-me", JSON.stringify(me));
        showDash();
      })
      .catch(() => showLogin("Please sign in to your workspace."));
  }
}
boot();
