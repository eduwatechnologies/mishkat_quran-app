// AlAdhan API (Islamic Network) - prayer times, Hijri date and Qibla. Free, no key.
const BASE = "https://api.aladhan.com/v1";

export type Timings = Record<"Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", string>;
export type DayData = { timings: Timings; hijri: string | null };

// method 3 = Muslim World League. Make this a user setting later.
export async function getTimings(date: Date, lat: number, lng: number, method = 3, school = 0): Promise<DayData> {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const res = await fetch(`${BASE}/timings/${dd}-${mm}-${date.getFullYear()}?latitude=${lat}&longitude=${lng}&method=${method}&school=${school}`);
  if (!res.ok) throw new Error(`AlAdhan API ${res.status}`);
  const d = (await res.json()).data;
  const t = d.timings;
  const clean = (v: string) => v.match(/\d{1,2}:\d{2}/)?.[0] ?? v;
  const h = d.date?.hijri;
  return {
    timings: {
      Fajr: clean(t.Fajr), Sunrise: clean(t.Sunrise), Dhuhr: clean(t.Dhuhr),
      Asr: clean(t.Asr), Maghrib: clean(t.Maghrib), Isha: clean(t.Isha),
    },
    hijri: h ? `${h.day} ${h.month?.en ?? ""} ${h.year}`.replace(/\s+/g, " ").trim() : null,
  };
}

// Compass bearing (degrees from true north) to the Kaaba.
export async function getQibla(lat: number, lng: number): Promise<number> {
  const res = await fetch(`${BASE}/qibla/${lat}/${lng}`);
  if (!res.ok) throw new Error(`AlAdhan API ${res.status}`);
  return (await res.json()).data.direction as number;
}

// A whole month of timings, keyed by DD-MM-YYYY. Used to schedule notifications ahead of time.
export async function getMonthTimings(lat: number, lng: number, year: number, month: number, method = 3, school = 0) {
  const res = await fetch(`${BASE}/calendar?latitude=${lat}&longitude=${lng}&method=${method}&school=${school}&month=${month}&year=${year}`);
  if (!res.ok) throw new Error(`AlAdhan API ${res.status}`);
  const days = (await res.json()).data as any[];
  const clean = (v: string) => v.match(/\d{1,2}:\d{2}/)?.[0] ?? v;
  const out: Record<string, Record<string, string>> = {};
  for (const d of days) {
    const t = d.timings;
    out[d.date.gregorian.date] = { Fajr: clean(t.Fajr), Dhuhr: clean(t.Dhuhr), Asr: clean(t.Asr), Maghrib: clean(t.Maghrib), Isha: clean(t.Isha) };
  }
  return out;
}
