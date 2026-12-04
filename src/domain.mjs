export function isoEAT(value) {
  const m = String(value)
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})[T ]([01]\d|2[0-3]):([0-5]\d)$/);
  if (!m) throw new Error("Enter a date and 24-hour time as YYYY-MM-DD HH:mm.");
  const day = new Date(m[1] + "T00:00:00Z");
  if (
    !Number.isFinite(day.getTime()) ||
    day.toISOString().slice(0, 10) !== m[1]
  )
    throw new Error("Enter a valid calendar date.");
  return new Date(m[1] + "T" + m[2] + ":" + m[3] + ":00+03:00").toISOString();
}
export function localEAT(iso) {
  const d = new Date(Date.parse(iso) + 3 * 3600000);
  return Number.isFinite(d.getTime())
    ? d.toISOString().slice(0, 16).replace("T", " ")
    : "";
}
export function defaultPublishAt(now = Date.now()) {
  return (
    new Date(now + 3 * 3600000 + 86400000).toISOString().slice(0, 10) + " 05:00"
  );
}
export function safeVideoUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      (u.hostname === "tiktok.com" || u.hostname.endsWith(".tiktok.com"))
      ? u.href
      : "#";
  } catch {
    return "#";
  }
}
export function csvCell(value) {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export function confirmedGivingShillings(ov) {
  return Number(ov.donations.last7days.cents) / 100;
}
