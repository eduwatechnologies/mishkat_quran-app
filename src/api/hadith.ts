// Hadith via the keyless fawazahmed0 CDN — versioned static JSON served by
// jsDelivr, so no API key and no rate limits, and safe to cache locally.
// Collection: An-Nawawi's Forty Hadith (42 entries), English + Arabic.
const BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";
const EN_EDITION = "eng-nawawi";
const AR_EDITION = "ara-nawawi";

export const NAWAWI_COUNT = 42;
export const NAWAWI_NAME = "An-Nawawi's 40";

export type Hadith = { number: number; english: string; arabic?: string };

type HadithFile = {
  metadata: { name: string };
  hadiths: { hadithnumber: number; text: string }[];
};

async function getEdition(edition: string, n: number): Promise<HadithFile> {
  const res = await fetch(`${BASE}/${edition}/${n}.json`);
  if (!res.ok) throw new Error(`Hadith API ${res.status}`);
  return res.json();
}

// English text only — used when scheduling the daily notification.
export async function getHadithText(n: number): Promise<string> {
  const en = await getEdition(EN_EDITION, n);
  return en.hadiths[0].text;
}

// A stable hadith for the given day: the same all day, a different one each day.
export function hadithNumberOfDay(d = new Date()): number {
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  return ((dayOfYear * 7 + d.getFullYear()) % NAWAWI_COUNT) + 1;
}

export async function getHadithOfDay(d = new Date()): Promise<Hadith> {
  const n = hadithNumberOfDay(d);
  // Arabic is a nice-to-have; fall back to English only if it fails.
  const [en, ar] = await Promise.all([
    getEdition(EN_EDITION, n),
    getEdition(AR_EDITION, n).catch(() => null),
  ]);
  const h = en.hadiths[0];
  return { number: h.hadithnumber, english: h.text, arabic: ar?.hadiths[0]?.text };
}
