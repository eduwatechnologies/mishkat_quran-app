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

export type AudioAyah = { numberInSurah: number; audio: string };
export const getSurahAudio = (surah: number, reciter: string) =>
  get<{ ayahs: AudioAyah[] }>(`/surah/${surah}/${reciter}`);

export type TextEdition = { identifier: string; language: string; name: string; englishName: string };
export const getTranslationEditions = () => get<TextEdition[]>(`/edition?format=text&type=translation`);
