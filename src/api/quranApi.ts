// AlQuran Cloud (Islamic Network) - free, no API key. Please keep calls rare and cache.
const BASE = "https://api.alquran.cloud/v1";

export const ARABIC_EDITION = "quran-uthmani";
export const TRANSLATION_EDITION = "en.sahih";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`AlQuran API ${res.status}`);
  const json = await res.json();
  return json.data as T;
}

export type ApiAyah = { numberInSurah: number; text: string; juz: number; page: number };
export type ApiSurah = {
  number: number; name: string; englishName: string; englishNameTranslation: string;
  revelationType: string; ayahs: ApiAyah[];
};
export const getQuran = (edition: string) => get<{ surahs: ApiSurah[] }>(`/quran/${edition}`);

// ---- audio (served from the Islamic Network CDN) ----
export type AudioEdition = { identifier: string; englishName: string; name: string };
export const getAudioEditions = () =>
  get<AudioEdition[]>(`/edition?format=audio&language=ar&type=versebyverse`);

// [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
// Combined "reciter + English translation" editions. Each ayah file plays the Arabic
// recitation and then its English translation, so the player needs no extra logic.
// They are static, so we keep them here rather than fetching them (the reciter list
// is cached, and this also surfaces them for users with an older cache).
/*
export const COMBINED_AUDIO_EDITIONS: AudioEdition[] = [
  {
    identifier: "en.misharyrashidalafasyenglishtranslationsaheehibrahimwalk",
    englishName: "Mishary Rashid Alafasy · Arabic + English (Saheeh)",
    name: "مشاري راشد العفاسي + English",
  },
  {
    identifier: "en.muhammadayyubenglishtranslationmuhsinkhanmikaalwaters",
    englishName: "Muhammad Ayyub · Arabic + English (Muhsin Khan)",
    name: "محمد أيوب + English",
  },
  {
    identifier: "en.sudaisandshuraymenglishtranslationpickthallaslamathar",
    englishName: "Sudais & Shuraym · Arabic + English (Pickthall)",
    name: "السديس والشريم + English",
  },
];
*/

export type AudioAyah = { numberInSurah: number; audio: string };
export const getSurahAudio = (surah: number, reciter: string) =>
  get<{ ayahs: AudioAyah[] }>(`/surah/${surah}/${reciter}`);

export type TextEdition = { identifier: string; language: string; name: string; englishName: string };
export const getTranslationEditions = () => get<TextEdition[]>(`/edition?format=text&type=translation`);
