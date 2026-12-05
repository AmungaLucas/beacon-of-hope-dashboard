/* ====== constants ====== */
const BOOKS = [
  "Genesis",
  "Exodus",
  "Leviticus",
  "Numbers",
  "Deuteronomy",
  "Joshua",
  "Judges",
  "Ruth",
  "1 Samuel",
  "2 Samuel",
  "1 Kings",
  "2 Kings",
  "1 Chronicles",
  "2 Chronicles",
  "Ezra",
  "Nehemiah",
  "Esther",
  "Job",
  "Psalms",
  "Proverbs",
  "Ecclesiastes",
  "Song of Songs",
  "Isaiah",
  "Jeremiah",
  "Lamentations",
  "Ezekiel",
  "Daniel",
  "Hosea",
  "Joel",
  "Amos",
  "Obadiah",
  "Jonah",
  "Micah",
  "Nahum",
  "Habakkuk",
  "Zephaniah",
  "Haggai",
  "Zechariah",
  "Malachi",
  "Matthew",
  "Mark",
  "Luke",
  "John",
  "Acts",
  "Romans",
  "1 Corinthians",
  "2 Corinthians",
  "Galatians",
  "Ephesians",
  "Philippians",
  "Colossians",
  "1 Thessalonians",
  "2 Thessalonians",
  "1 Timothy",
  "2 Timothy",
  "Titus",
  "Philemon",
  "Hebrews",
  "James",
  "1 Peter",
  "2 Peter",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Revelation",
];
const $ = (id) => document.getElementById(id);
const kes = (n) => "KES " + Number(n).toLocaleString("en-KE");
const when = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-KE", {
        timeZone: "Africa/Nairobi",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let token = localStorage.getItem("boh-studio-token") || "";
let me;
try {
  me = JSON.parse(localStorage.getItem("boh-studio-me") || "null");
} catch {
  me = null;
}
const isAdmin = () => me?.role === "admin";
let devEditingId = null,
  devRow = null,
  devPendingSw = null,
  insEditingId = null,
  insRow = null,
  donPage = 1,
  donItems = [];

/* ====== devotions ====== */
function fillBooks() {
  $("devBook").innerHTML = BOOKS.map(
    (name, i) => `<option value="${i + 1}">${i + 1}. ${name}</option>`,
  ).join("");
  $("devBook").value = "19";
}
function devFormFrom(row) {
  for (const f of [
    "title",
    "subtitle",
    "reflection",
    "application",
    "prayer",
    "question",
  ])
    $(`en_${f}`).value = row?.en?.[f] || "";
  $("devBook").value = String(row?.bookId || 19);
  $("devChapter").value = row?.chapter || 23;
  $("devVerseStart").value = row?.verseStart || 1;
  $("devVerseEnd").value = row?.verseEnd || 6;
  $("devCategory").value = row?.category || "";
  $("devMinutes").value = row?.minutes || 5;
  $("devTheme").value = "";
}
function devFormPayload() {
  const en = {};
  // Kiswahili is produced automatically by AI (Generate) or preserved from the
  // stored row — it is never hand-edited in this form.
  const sw = devPendingSw || devRow?.sw || {};
  for (const f of [
    "title",
    "subtitle",
    "reflection",
    "application",
    "prayer",
    "question",
  ])
    en[f] = $(`en_${f}`).value;
  return {
    en,
    sw,
    bookId: Number($("devBook").value),
    chapter: Number($("devChapter").value),
    verseStart: Number($("devVerseStart").value),
    verseEnd: Number($("devVerseEnd").value),
    category: $("devCategory").value,
    minutes: Number($("devMinutes").value),
  };
}

/* ====== whatsapp ====== */
let waQrTimer = null;
let waShowAll = false;
async function loadWhatsappConnection() {
  try {
    const data = await api("/studio/whatsapp/qr");
    if (data.linked) {
      if (waQrTimer) {
        clearInterval(waQrTimer);
        waQrTimer = null;
      }
      $("waConnBody").innerHTML =
        `<div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center">
           <span class="chip success">Linked${data.phone ? " · +" + esc(data.phone) : ""}</span>
           <span class="hint">The bot sits in your groups and delivers publishes.${data.connectedAt ? " Connected " + when(data.connectedAt) + "." : ""}</span>
           <button class="mini danger" id="waReset">Reset session (new QR)</button>
         </div>`;
      $("waReset").addEventListener("click", waReset);
    } else {
      $("waConnBody").innerHTML = data.qr
        ? `<div style="display:flex; flex-wrap:wrap; gap:16px; align-items:center">
             <img alt="WhatsApp pairing QR" src="data:image/png;base64,${data.qr}" style="width:200px; max-width:100%; border-radius:12px; border:1px solid var(--line)">
             <div class="hint" style="flex:1; min-width:220px">On the bot phone: <b>WhatsApp → Settings → Linked devices → Link a device</b> — scan within ~60 seconds. This QR refreshes itself; if the phone says it expired, wait a moment and scan the next one. Use a dedicated ministry number, not your personal line.</div>
           </div>`
        : `<div class="hint">${data.stale ? "The previous QR expired — the bot is retrying and a fresh one appears here within a minute (this page refreshes itself)." : "Bot process not reachable yet — the watchdog starts it within a few minutes. This page retries automatically."}</div>`;
      if (!waQrTimer) waQrTimer = setInterval(loadWhatsappConnection, 10000);
    }
  } catch (e) {
    /* transient; retried by the timer */
  }
}
async function performWaReset() {
  await withBusy($("waReset"), "Resetting…", async () => {
    try {
      const r = await api("/studio/whatsapp/reset", {
        method: "POST",
        body: "{}",
      });
      $("waMsg").textContent =
        r.note || "Reset queued — a fresh QR appears within 20 seconds.";
      setTimeout(loadWhatsappConnection, 21000);
    } catch (e) {
      $("waMsg").textContent = "⚠ " + e.message;
    }
  });
}
async function loadWhatsappGroups() {
  try {
    const data = await api("/studio/whatsapp/groups");
    $("waGroupsTable").querySelector("tbody").innerHTML =
      data.items
        .filter((group) => waShowAll || group.active)
        .map(
          (g) =>
            `<tr>
        <td>${esc(g.name || g.jid)}<div class="reason" style="overflow-wrap:anywhere">${esc(g.jid)}</div></td>
        <td><input value="${esc(g.category || "")}" data-wacat="${g.id}" placeholder="all" style="max-width:110px"></td>
        <td><input type="text" placeholder="HH:mm" aria-label="Daily delivery time in East Africa Time" value="${esc(g.sendTime || "")}" data-watime="${g.id}" style="max-width:110px"></td>
        <td><input type="checkbox" aria-label="Active group delivery" data-waactive="${g.id}" ${g.active ? "checked" : ""}></td>
        <td style="white-space:nowrap"><button class="mini primary" data-wasave="${g.id}">Save</button> <button class="mini" data-watest="${g.id}">Test</button></td>
      </tr>`,
        )
        .join("") ||
      '<tr><td colspan="5" class="muted">No active groups. Manage all groups or sync to discover more.</td></tr>';
    window.__waGroups = data.items;
  } catch (e) {
    if (e.message !== "auth") $("waGroupsMsg").textContent = "⚠ " + e.message;
  }
}
async function syncWhatsappGroups() {
  await withBusy($("waGroupsSync"), "Syncing…", async () => {
    try {
      const r = await api("/studio/whatsapp/groups/sync", { method: "POST" });
      $("waGroupsMsg").textContent = r.note || "Sync queued.";
      waShowAll = true;
      $("waAllGroups").textContent = "Back to active groups";
      await loadWhatsappGroups();
      setTimeout(loadWhatsappGroups, 22000);
    } catch (e) {
      if (e.message !== "auth") $("waGroupsMsg").textContent = "⚠ " + e.message;
    }
  });
}
async function performWhatsappSend(id) {
  const group = (window.__waGroups || []).find((g) => g.id === id);
  if (!group) return;
  await withBusy(
    document.querySelector(`[data-watest="${id}"]`),
    "Queuing…",
    async () => {
      try {
        const r = await api("/studio/whatsapp/test-send", {
          method: "POST",
          body: JSON.stringify({ target: group.jid, name: group.name }),
        });
        $("waGroupsMsg").textContent = r.note || "Test queued.";
      } catch (e) {
        if (e.message !== "auth")
          $("waGroupsMsg").textContent = "⚠ " + e.message;
      }
    },
  );
}
async function saveWhatsappGroup(id) {
  const group = (window.__waGroups || []).find((g) => g.id === id);
  if (!group) return;
  const payload = {
    name: group.name,
    category:
      document.querySelector(`[data-wacat="${id}"]`)?.value?.trim() ??
      group.category,
    sendTime: document.querySelector(`[data-watime="${id}"]`)?.value || null,
    active: Boolean(document.querySelector(`[data-waactive="${id}"]`)?.checked),
  };
  await withBusy(
    document.querySelector(`[data-wasave="${id}"]`),
    "Saving…",
    async () => {
      try {
        await api("/studio/whatsapp/groups/" + id, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        $("waGroupsMsg").textContent =
          "Group saved " + new Date().toLocaleTimeString();
        await loadWhatsappGroups();
      } catch (e) {
        if (e.message !== "auth")
          $("waGroupsMsg").textContent = "⚠ " + e.message;
      }
    },
  );
}
async function loadWhatsapp() {
  try {
    const [data] = await Promise.all([
      api("/studio/whatsapp"),
      loadWhatsappGroups(),
      loadWhatsappConnection(),
    ]);
    $("waConfig").textContent = data.bot?.linked || data.configured
      ? "Delivery is connected."
      : "Delivery is offline. Pending deliveries will wait for a connection.";
    $("waTable").querySelector("tbody").innerHTML = data.items.map((row) => {
      const pending = row.status === "queued";
      const status = pending && row.attempts >= 10 ? "Failed"
        : pending && row.delivery_at && !row.group_active ? "Paused"
        : pending && Date.parse(row.delivery_at) > Date.now() ? "Scheduled"
        : row.status;
      return `<tr><td>${when(row.sent_at || row.delivery_at || row.created_at)}</td>
        <td>${esc(row.content_title || row.kind)}</td><td>${esc(row.group_name || row.target)}</td>
        <td>${esc(status)}</td><td>${row.attempts}</td><td>${esc(row.error || "")}</td>
        <td>${pending ? `<button class="mini primary" data-wadispatch="${esc(row.id)}">${row.attempts ? "Retry now" : "Dispatch now"}</button>` : ""}</td></tr>`;
    }).join("") || '<tr><td colspan="7" class="muted">No deliveries queued.</td></tr>';
  } catch (e) {
    if (e.message !== "auth") $("waMsg").textContent = "⚠ " + e.message;
  }
}
async function performWaFlush() {
  try {
    const r = await api("/studio/whatsapp/flush", {
      method: "POST",
      body: "{}",
    });
    $("waMsg").textContent = r.note || (r.tried
      ? `Attempted ${r.tried}, sent ${r.sent}.`
      : "No failed deliveries to retry.");
    await loadWhatsapp();
  } catch (e) {
    if (e.message !== "auth") $("waMsg").textContent = "⚠ " + e.message;
  }
}

/* ====== events ====== */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function loginFieldErrors(field) {
  const email = $("email").value.trim();
  const password = $("password").value;
  const emailErr = !email
    ? "Enter your email address."
    : !EMAIL_RE.test(email)
      ? "That email address does not look right."
      : "";
  const pwErr = !password
    ? "Enter your password."
    : password.length < 8
      ? "Passwords are at least 8 characters."
      : "";
  if (!field || field === "email") $("emailErr").textContent = emailErr;
  if (!field || field === "password") $("passwordErr").textContent = pwErr;
  return !emailErr && !pwErr;
}
$("email").addEventListener("blur", () => {
  if ($("email").value.trim()) loginFieldErrors("email");
});
$("pwToggle").addEventListener("click", () => {
  const input = $("password");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  $("pwToggle").setAttribute(
    "aria-label",
    show ? "Hide password" : "Show password",
  );
});
async function doLogin() {
  $("loginErr").textContent = "";
  if (!loginFieldErrors()) return;
  await withBusy($("loginBtn"), "Signing in…", async () => {
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: $("email").value.trim(),
          password: $("password").value,
        }),
      });
      if (!["admin", "editor"].includes(data.user.role)) {
        $("loginErr").textContent =
          "This account is not part of the editorial team.";
        return;
      }
      token = data.token;
      me = data.user;
      localStorage.setItem("boh-studio-token", token);
      localStorage.setItem("boh-studio-me", JSON.stringify(me));
      showDash();
    } catch (e) {
      $("loginErr").textContent = e.message === "auth" ? "" : e.message;
    }
  });
}
$("loginBtn").addEventListener("click", doLogin);
$("password").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doLogin();
});
$("email").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doLogin();
});
$("logoutBtn").addEventListener("click", async () => {
  try {
    await api("/auth/logout", { method: "POST", body: "{}" });
  } catch {}
  showLogin();
});
$("menuBtn").addEventListener("click", () =>
  setDrawer(!document.body.classList.contains("drawer-open")),
);
$("backdrop").addEventListener("click", () => setDrawer(false));
$("nav").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (b) activate(b.dataset.tab);
});

$("devStatus").addEventListener("change", loadDevotions);
$("devRefresh").addEventListener("click", loadDevotions);
$("devQ").addEventListener("keydown", (e) => {
  if (e.key === "Enter") loadDevotions();
});
$("devNew").addEventListener("click", () => newDraft("dev"));
$("devClose").addEventListener("click", () => closeEditor("dev"));
$("devGenerate").addEventListener("click", devGenerate);
$("devSave").addEventListener("click", devSave);
$("devSubmit").addEventListener("click", () => devAction("submit"));
$("devPublish").addEventListener("click", () => devAction("publish"));
$("devUnpublish").addEventListener("click", () => devAction("unpublish"));
$("devAutofill").addEventListener("click", async () => {
  $("devMsg").textContent = "Generating tomorrow's devotion…";
  try {
    const r = await api("/studio/devotionals/autofill", {
      method: "POST",
      body: "{}",
    });
    $("devMsg").textContent = r.created
      ? "Draft for tomorrow created (status: review). Open it to review and publish."
      : `Nothing to do — ${r.reason || r.status}.`;
    await loadDevotions();
  } catch (e) {
    if (e.message !== "auth") $("devMsg").textContent = "⚠ " + e.message;
  }
});
$("devTable").addEventListener("click", (e) => {
  const id = e.target?.dataset?.edit;
  if (!id) return;
  api("/studio/devotionals/" + id)
    .then(openDevEditor)
    .catch((err) => {
      if (err.message !== "auth") $("devMsg").textContent = "⚠ " + err.message;
    });
});

$("insNew").addEventListener("click", () => newDraft("ins"));
$("insClose").addEventListener("click", () => closeEditor("ins"));
$("insSave").addEventListener("click", insSave);
$("insSubmit").addEventListener("click", () => insAction("submit"));
$("insPublish").addEventListener("click", () => insAction("publish"));
$("insUnpublish").addEventListener("click", () => insAction("unpublish"));
$("insDelete").addEventListener("click", () => insAction("delete"));
$("insTable").addEventListener("click", (e) => {
  const id = e.target?.dataset?.insedit;
  if (id && window.__insRows?.[id]) openInsEditor(window.__insRows[id]);
});

$("donStatus").addEventListener("change", () => loadDonations(true));
$("donRefresh").addEventListener("click", () => loadDonations(true));
$("donMore").addEventListener("click", () => loadDonations(false));
$("donCsv").addEventListener("click", exportCsv);
$("aiEntSave").addEventListener("click", grantAi);
$("aiEntTable").addEventListener("click", (e) => {
  if (e.target?.dataset?.revoke) revokeAi(e.target.dataset.revoke);
});
$("waFlush").addEventListener("click", waFlush);
$("waGroupsReload").addEventListener("click", loadWhatsappGroups);
$("waAllGroups").addEventListener("click", () => {
  waShowAll = !waShowAll;
  $("waAllGroups").textContent = waShowAll ? "Back to active groups" : "Manage all groups";
  void loadWhatsappGroups();
});
$("waTable").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-wadispatch]");
  if (!button) return;
  await withBusy(button, "Dispatching…", async () => {
    try {
      const result = await api("/studio/whatsapp/queue/" + encodeURIComponent(button.dataset.wadispatch) + "/dispatch", {
        method: "POST", body: "{}",
      });
      $("waMsg").textContent = result.note;
      await loadWhatsapp();
    } catch (error) {
      $("waMsg").textContent = error.message;
    }
  });
});
$("waGroupsSync").addEventListener("click", syncWhatsappGroups);
$("waGroupsTable").addEventListener("click", (e) => {
  if (e.target?.dataset?.wasave) saveWhatsappGroup(e.target.dataset.wasave);
  if (e.target?.dataset?.watest) testWhatsappSend(e.target.dataset.watest);
});
