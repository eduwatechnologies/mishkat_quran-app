import { dateKey } from "@/api/islamic";

export type TimesByDate = Record<string, Record<string, string>>; // "DD-MM-YYYY" -> { Fajr: "05:12", ... }
export type WidgetData = {
  next: string;
  nextTime: string;
  inText: string;
  rows: { name: string; time: string; next: boolean; done: boolean }[];
};

const NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

function at(d: Date, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const x = new Date(d);
  x.setHours(h, m, 0, 0);
  return x;
}

export function computeWidgetData(times: TimesByDate, now = new Date()): WidgetData | null {
  const today = times[dateKey(now)];
  if (!today) return null;

  let next: string | undefined = NAMES.find((n) => today[n] && at(now, today[n]) > now);
  let nextTime = next ? today[next] : "";
  let nextAt = next ? at(now, nextTime) : null;
  let tomorrow = false;
  if (!next) {
    const tm = new Date(now);
    tm.setDate(now.getDate() + 1);
    const t = times[dateKey(tm)];
    if (!t?.Fajr) return null;
    next = "Fajr"; nextTime = t.Fajr; nextAt = at(tm, t.Fajr); tomorrow = true;
  }
  const mins = Math.max(1, Math.round((nextAt!.getTime() - now.getTime()) / 60000));
  return {
    next,
    nextTime,
    inText: mins >= 60 ? `in ${Math.floor(mins / 60)}h ${mins % 60}m` : `in ${mins} min`,
    rows: NAMES.map((n) => ({
      name: n, time: today[n], next: !tomorrow && n === next, done: at(now, today[n]) <= now,
    })),
  };
}
