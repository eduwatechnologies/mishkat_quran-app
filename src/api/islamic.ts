// Islamic Network "ilm" APIs (early access, free, no key): Pray (devotional calendar),
// Events (history by Hijri date). Plus the 99 Names from AlAdhan. Always cache responses.
export type Lang = Record<string, string>;
export type Prose = Record<string, { raw: string; html?: string }>;
export type Recitation = { slug: string; name: Lang; formula: string; translations?: Lang; source?: string };
export type MonthRef = { number: number; name: Lang };

export type PrayDay = {
  number: number; name?: Lang; description?: Prose; what_to_do?: Prose;
  salaats: { name: Lang; highlights?: Record<string, string[]>; note?: string; times?: { label: string }[] }[];
  salawaats: Recitation[]; adhkaars: Recitation[]; duas: Recitation[];
};
export type PrayToday = {
  date: { hijri?: { year: number; month: number; day: number } };
  month: MonthRef | null;
  day: PrayDay | null;
  next: { number: number; month: MonthRef; name?: Lang } | null;
};

export type CalEvent = { slug: string; title: Lang; category?: string; year?: { hijri?: number; gregorian?: number } };
export type EventsToday = {
  date: { hijri?: { year: number; month: number; day: number } };
  month: MonthRef | null;
  events: CalEvent[];
  next: (CalEvent & { date: { month: number; day: number } }) | null;
};
export type NameOfAllah = { number: number; name: string; transliteration: string; meaning: string };

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()).data as T;
}

export const dateKey = (d = new Date()) =>
  `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;

export const getPrayToday = (date: string) => get<PrayToday>(`https://pray.api.islamic.network/v1/calendar/today?date=${date}`);
export const getEventsToday = (date: string) => get<EventsToday>(`https://events.api.islamic.network/v1/calendar/today?date=${date}`);
export const getEventDescription = async (slug: string) => {
  const e = await get<{ description?: Prose }>(`https://events.api.islamic.network/v1/events/${slug}`);
  return pickProse(e.description);
};

export async function getNames(): Promise<NameOfAllah[]> {
  const list = await get<any[]>("https://api.aladhan.com/v1/asmaAlHusna");
  return list
    .map((n) => ({ number: n.number, name: n.name, transliteration: n.transliteration, meaning: n.en?.meaning ?? n.meaning ?? "" }))
    .sort((a, b) => a.number - b.number);
}

// ---- helpers for language-keyed fields ----
export const pick = (o?: Lang, prefer = ["en", "ar-Latn", "ar"]) => {
  if (!o) return "";
  for (const k of prefer) if (o[k]) return o[k];
  return Object.values(o)[0] ?? "";
};
const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`#>]/g, "").trim();
export const pickProse = (p?: Prose) => plain(p?.en?.raw ?? Object.values(p ?? {})[0]?.raw ?? "");
export const pickList = (h?: Record<string, string[]>) => h?.en ?? Object.values(h ?? {})[0] ?? [];
