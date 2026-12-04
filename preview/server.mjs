// Fictional, in-memory design review. Never talks to live providers or databases.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const source = new URL("../admin.html", import.meta.url),
  now = Date.now();
const iso = (offset = 0) => new Date(now + offset * 86400000).toISOString();
const day = (offset = 0) =>
  new Date(now + 3 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
const people = [
  {
    id: "preview-admin",
    name: "Amunga Lucas",
    email: "admin@example.test",
    role: "admin",
    createdAt: iso(-70),
  },
  {
    id: "preview-editor",
    name: "Sarah Wanjiru",
    email: "editor@example.test",
    role: "editor",
    createdAt: iso(-48),
  },
  {
    id: "reader-1",
    name: "David Otieno",
    email: "david@example.test",
    role: "user",
    createdAt: iso(-14),
  },
  {
    id: "reader-2",
    name: "Grace Akinyi",
    email: "grace@example.test",
    role: "user",
    createdAt: iso(-7),
  },
];
const content = [
  [
    "hope-waiting",
    "Hope in the waiting",
    "review",
    19,
    27,
    14,
    "Patience is a quiet kind of faith.",
  ],
  [
    "enough-today",
    "Enough for today",
    "published",
    40,
    6,
    34,
    "Trusting God with what is right in front of you.",
  ],
  [
    "still-waters",
    "Beside still waters",
    "draft",
    19,
    23,
    2,
    "Rest is an invitation, not a reward.",
  ],
  [
    "small-beginnings",
    "The beauty of small beginnings",
    "published",
    38,
    4,
    10,
    "God is at work in the everyday.",
  ],
  [
    "courage-tomorrow",
    "Grace for the next step",
    "draft",
    6,
    1,
    9,
    "You do not have to see the whole path.",
  ],
  [
    "quiet-trust",
    "A quiet kind of trust",
    "review",
    20,
    3,
    5,
    "Let faith have the final word.",
  ],
].map(([id, title, status, bookId, chapter, verseStart, subtitle], i) => ({
  id,
  status,
  bookId,
  chapter,
  verseStart,
  verseEnd: verseStart,
  category: "Daily walk",
  minutes: 5,
  publishAt: status === "published" ? iso(i === 1 ? 1 : -i) : null,
  updatedAt: iso(-i / 3),
  en: {
    title,
    subtitle,
    reflection:
      "Hope often grows in the quiet places. When the way ahead feels uncertain, we can return to the promise that God is near.\n\nTake a moment today to be still. You do not need every answer to take the next faithful step.",
    application: "Choose one small act of trust today.",
    prayer: "Lord, help me trust your timing. Amen.",
    question: "Where is God inviting you to be patient?",
  },
  sw: { title: "Tumaini katika kusubiri", reflection: "Mungu yu karibu nasi." },
}));
const inspirations = [
  {
    id: "video-1",
    title: "A reminder for the difficult days",
    description: "There is still hope in the middle of the story.",
    titleSw: "",
    descriptionSw: "",
    category: "Encouragement",
    status: "published",
    publishAt: iso(-1),
    url: "https://www.tiktok.com/@beacon/video/1234567890123456789",
  },
  {
    id: "video-2",
    title: "Faith in the little things",
    description: "Small moments of grace.",
    titleSw: "",
    descriptionSw: "",
    category: "Faith",
    status: "draft",
    publishAt: null,
    url: "https://www.tiktok.com/@beacon/video/1234567890123456788",
  },
];
const donations = Array.from({ length: 8 }, (_, i) => ({
  id: "gift-" + i,
  amount: [1000, 2500, 500, 1500, 250, 5000, 100, 750][i],
  currency: "KES",
  method: i % 3 ? "mpesa" : "card",
  status: i === 3 ? "pending" : i === 6 ? "failed" : "success",
  email: people[i % 4].email,
  reference: "BHOPE-" + (1924 + i),
  createdAt: iso(-i / 4),
  failureReason: null,
}));
const entitlements = [
  {
    userId: "reader-1",
    name: people[2].name,
    email: people[2].email,
    paidUntil: iso(25),
    note: "Monthly member access",
  },
  {
    userId: "reader-2",
    name: people[3].name,
    email: people[3].email,
    paidUntil: null,
    note: "Previous support adjustment",
  },
];
const journey = {
  completions7: 286,
  completions30: 1052,
  activeStreaks: 74,
  completersTotal: 182,
  graceUses30: 12,
  backfills30: 9,
  perDay: [25, 39, 32, 48, 36, 45, 61].map((count, i) => ({
    date: day(i - 6),
    count,
  })),
};
const mood = {
  total7: 184,
  total30: 728,
  byMood: [
    { mood: "grateful", count: 76 },
    { mood: "hopeful", count: 52 },
    { mood: "peaceful", count: 34 },
    { mood: "anxious", count: 14 },
    { mood: "low", count: 8 },
  ],
};
const gifts = {
  success: { count: 132, cents: 12645000 },
  today: { count: 7, cents: 495000 },
  last7days: { count: 28, cents: 1875000 },
  pending: { count: 3, cents: 225000 },
  failed: { count: 5, cents: 55000 },
  reversed: { count: 1, cents: 10000 },
};
const groups = [
  {
    id: "group-1",
    jid: "preview-community@g.us",
    name: "Daily hope · community",
    category: "Daily walk",
    sendTime: "05:00",
    active: true,
  },
  {
    id: "group-2",
    jid: "preview-youth@g.us",
    name: "Young & rooted",
    category: "Faith",
    sendTime: "06:30",
    active: true,
  },
];
const audit = [
  {
    actor: "Amunga Lucas",
    action: "devotional.publish",
    target: "Enough for today",
    createdAt: iso(-0.1),
    details: { scheduled: true },
  },
  {
    actor: "Sarah Wanjiru",
    action: "devotional.submit",
    target: "Hope in the waiting",
    createdAt: iso(-0.2),
    details: { status: "review" },
  },
];
let user = people[0];
async function handle(req, res) {
  const url = new URL(req.url, "http://preview.local"),
    p = url.pathname.replace("/api/v1", "");
  res.setHeader("Cache-Control", "no-store");
  if (p === "/mobile") {
    res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" });
    res.end(
      '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studio mobile layout review</title><body style="margin:0;padding:24px;background:#e2e8f0;font-family:system-ui"><h1 style="font-size:18px">Mobile layout · 390px</h1><iframe title="Mobile Studio preview" src="/admin.html" style="width:390px;height:844px;max-width:100%;border:1px solid #94a3b8;border-radius:12px;background:white"></iframe></body></html>',
    );
    return;
  }
  if (!url.pathname.startsWith("/api/v1/")) {
    if (!["/", "/admin", "/admin.html"].includes(url.pathname)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const banner =
      "<div class=\"preview-banner\">DESIGN PREVIEW · Fictional data · No payments or WhatsApp messages are sent. <button class=\"text-action\" onclick=\"document.getElementById('email').value='admin@example.test';document.getElementById('password').value='StudioPreview2026'\">Fill admin sign-in</button> · <button class=\"text-action\" onclick=\"document.getElementById('email').value='editor@example.test';document.getElementById('password').value='StudioPreview2026'\">Fill editor sign-in</button></div>";
    res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" });
    res.end(
      (await readFile(source, "utf8")).replace("<body>", "<body>" + banner),
    );
    return;
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  let out = {},
    status = 200;
  if (p === "/auth/login") {
    const match = people.find(
      (r) => r.email === body.email && ["admin", "editor"].includes(r.role),
    );
    if (match && body.password === "StudioPreview2026") {
      user = match;
      out = { user, token: "preview-" + user.id };
    } else {
      status = 401;
      out = {
        error: "Use the fictional sign-in actions in the preview banner.",
      };
    }
  } else if (p === "/auth/me") {
    user = people.find(
      (r) => req.headers.authorization === "Bearer preview-" + r.id,
    );
    if (!user) {
      status = 401;
      out = { error: "Please sign in." };
    } else out = user;
  } else if (p === "/auth/logout") out = { ok: true };
  else if (
    !people.some((r) => req.headers.authorization === "Bearer preview-" + r.id)
  ) {
    status = 401;
    out = { error: "Please sign in." };
  } else if (p === "/admin/overview")
    out = {
      donations: gifts,
      content: { users: 1248, devotionals: 86, inspirations: 24, notes: 0 },
    };
  else if (p === "/studio/mood/summary") out = mood;
  else if (p === "/studio/journey/summary") out = journey;
  else if (p === "/studio/devotionals/generate")
    out = {
      draft: {
        en: { ...content[0].en, title: "A little hope for today" },
        sw: content[0].sw,
      },
    };
  else if (p === "/studio/devotionals/autofill")
    out = {
      created: false,
      reason: "an upcoming devotional is already scheduled",
    };
  else if (p === "/studio/devotionals" && req.method === "GET") {
    const q = url.searchParams.get("q") || "",
      filter = url.searchParams.get("status"),
      page = Number(url.searchParams.get("page")) || 1,
      limit = Number(url.searchParams.get("limit")) || 10,
      rows = content.filter(
        (r) =>
          (!filter || filter === r.status) &&
          r.en.title.toLowerCase().includes(q.toLowerCase()),
      );
    out = {
      items: rows.slice((page - 1) * limit, page * limit),
      page,
      total: rows.length,
      hasMore: page * limit < rows.length,
    };
  } else if (p === "/studio/devotionals" && req.method === "POST") {
    const row = {
      ...body,
      id: "preview-" + Date.now(),
      status: "draft",
      publishAt: null,
      updatedAt: iso(),
    };
    content.unshift(row);
    out = row;
  } else if (p.startsWith("/studio/devotionals/")) {
    const parts = p.split("/"),
      row = content.find((r) => r.id === parts[3]);
    if (!row) {
      status = 404;
      out = { error: "Reading not found." };
    } else {
      if (req.method === "PUT") Object.assign(row, body, { updatedAt: iso() });
      if (parts[4])
        Object.assign(row, {
          status:
            parts[4] === "publish"
              ? "published"
              : parts[4] === "submit"
                ? "review"
                : "draft",
          ...(body.publishAt ? { publishAt: body.publishAt } : {}),
        });
      out = row;
    }
  } else if (p === "/studio/inspirations" && req.method === "GET")
    out = { items: inspirations };
  else if (p === "/studio/inspirations" && req.method === "POST") {
    const row = { ...body, id: "ins-" + Date.now(), status: "draft" };
    inspirations.unshift(row);
    out = row;
  } else if (p.startsWith("/studio/inspirations/")) {
    const parts = p.split("/"),
      row = inspirations.find((r) => r.id === parts[3]);
    if (req.method === "DELETE") {
      if (row) inspirations.splice(inspirations.indexOf(row), 1);
      status = 204;
    } else {
      if (row && req.method === "PUT") Object.assign(row, body);
      if (row && parts[4])
        row.status =
          parts[4] === "publish"
            ? "published"
            : parts[4] === "submit"
              ? "review"
              : "draft";
      out = row || {};
    }
  } else if (p === "/studio/accounts") out = { items: people };
  else if (p.startsWith("/studio/accounts/")) {
    const row = people.find((r) => r.id === p.split("/")[3]);
    if (row) row.role = body.role;
    out = { ok: true };
  } else if (p === "/studio/donations") {
    const rows = donations.filter(
      (r) =>
        !url.searchParams.get("status") ||
        r.status === url.searchParams.get("status"),
    );
    out = {
      items: rows,
      page: 1,
      total: rows.length,
      hasMore: false,
      totals: {
        success: { amount: 126450, count: 132 },
        pending: { amount: 2250, count: 3 },
        failed: { amount: 550, count: 5 },
        reversed: { amount: 100, count: 1 },
      },
    };
  } else if (p === "/studio/ai/usage")
    out = {
      items: [
        {
          userId: "reader-1",
          name: people[2].name,
          email: people[2].email,
          day: day(),
          attempts: 3,
        },
        {
          userId: "reader-2",
          name: people[3].name,
          email: people[3].email,
          day: day(-1),
          attempts: 2,
        },
      ],
    };
  else if (p === "/studio/ai/entitlements") out = { items: entitlements };
  else if (p.startsWith("/studio/ai/entitlements/")) {
    const id = p.split("/")[4],
      person = people.find((r) => r.id === id);
    let row = entitlements.find((r) => r.userId === id);
    if (!row && person) {
      row = { userId: id, name: person.name, email: person.email };
      entitlements.push(row);
    }
    if (row) Object.assign(row, body);
    out = { ok: true };
  } else if (p === "/studio/whatsapp/qr")
    out = { linked: true, phone: "254700000000", connectedAt: iso(-4) };
  else if (p === "/studio/whatsapp/groups" && req.method === "GET")
    out = { items: groups };
  else if (p.startsWith("/studio/whatsapp/groups/") && req.method === "PUT") {
    Object.assign(groups.find((r) => r.id === p.split("/")[4]) || {}, body);
    out = { ok: true };
  } else if (p === "/studio/whatsapp")
    out = {
      configured: true,
      items: [
        {
          created_at: iso(-0.1),
          kind: "devotional",
          target: "Daily hope · community",
          status: "sent",
          attempts: 1,
          error: null,
        },
      ],
    };
  else if (p.startsWith("/studio/whatsapp/"))
    out = {
      ok: true,
      note: "Preview action completed. No message was sent.",
      tried: 0,
      sent: 0,
    };
  else if (p === "/studio/audit") out = { items: audit };
  else {
    status = 404;
    out = { error: "This preview endpoint is not available." };
  }
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(status === 204 ? "" : JSON.stringify(out));
}
const index = process.argv.indexOf("--port"),
  port =
    (index >= 0 ? Number(process.argv[index + 1]) : Number(process.env.PORT)) ||
    3000;
createServer((req, res) =>
  handle(req, res).catch(() => {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Preview request failed." }));
  }),
).listen(port, "0.0.0.0", () => console.log("Studio design preview ready"));
