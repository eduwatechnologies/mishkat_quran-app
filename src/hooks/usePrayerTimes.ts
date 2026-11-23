import { useEffect, useMemo, useState } from "react";
import { getKv, setKv } from "@/db";
import { DayData, getTimings } from "@/api/aladhan";
import { getCoords } from "@/services/location";
import { useSettings } from "@/store/settings";

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYERS)[number];
export type PrayerStatus = "done" | "next" | "upcoming";

function at(base: Date, hhmm: string, dayOffset = 0) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(base);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d;
}

export function formatCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function usePrayerTimes() {
  const [day, setDay] = useState<DayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());
  const method = useSettings((s) => s.method);
  const school = useSettings((s) => s.school);
  const prayerOverrides = useSettings((s) => s.prayerOverrides);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { lat, lng } = await getCoords();
      const today = new Date();
      const key = `day2:${today.toDateString()}:${lat.toFixed(1)},${lng.toFixed(1)}:${method}:${school}`;
      const cached = getKv(key);
      if (cached) { if (!cancelled) setDay(JSON.parse(cached)); return; }
      try {
        const d = await getTimings(today, lat, lng, method, school);
        setKv(key, JSON.stringify(d));
        if (!cancelled) setDay(d);
      } catch (e: any) {
        if (!cancelled) setError(e.message ?? "Could not load prayer times");
      }
    })();
    return () => { cancelled = true; };
  }, [method, school]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return useMemo(() => {
    if (!day) {
      return { timings: null, calc: {} as Record<string, string>, hijri: null as string | null, error, next: null, remainingMs: 0, fraction: 0, manual: {} as Record<string, string>, statusOf: (_n: PrayerName): PrayerStatus => "upcoming" };
    }
    const { hijri } = day;
    // Apply the user's manual corrections on top of the calculated times.
    const timings = { ...day.timings } as Record<string, string>;
    for (const n of PRAYERS) if (prayerOverrides[n]) timings[n] = prayerOverrides[n];
    const list = PRAYERS.map((name) => ({ name, at: at(now, timings[name]) }));
    let next: { name: PrayerName; at: Date } | undefined = list.find((p) => p.at > now);
    let prevAt: Date;
    if (next) {
      const i = list.findIndex((p) => p.name === next!.name);
      prevAt = i > 0 ? list[i - 1].at : at(now, timings.Isha, -1);
    } else {
      next = { name: "Fajr", at: at(now, timings.Fajr, 1) };
      prevAt = list[4].at;
    }
    const span = next.at.getTime() - prevAt.getTime();
    const fraction = Math.min(1, Math.max(0, (now.getTime() - prevAt.getTime()) / span));
    const nextName = next.name;
    const statusOf = (n: PrayerName): PrayerStatus =>
      n === nextName ? "next" : list.find((p) => p.name === n)!.at < now ? "done" : "upcoming";
    return { timings, calc: day.timings as Record<string, string>, hijri, error, next, remainingMs: next.at.getTime() - now.getTime(), fraction, manual: prayerOverrides, statusOf };
  }, [day, now, error, prayerOverrides]);
}
