const zone = "Asia/Kolkata";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: zone });
const label = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export function groupByDay(rows) {
  const groups = new Map();
  for (const row of rows) {
    const day = dayKey.format(new Date(row.created_at));
    groups.set(day, [...(groups.get(day) ?? []), row]);
  }
  return [...groups];
}

export function dayLabel(day) {
  return label.format(new Date(`${day}T00:00:00Z`));
}

export function todayOnly(rows, now = new Date()) {
  const today = dayKey.format(now);
  return rows.filter((row) => dayKey.format(new Date(row.created_at)) === today);
}
