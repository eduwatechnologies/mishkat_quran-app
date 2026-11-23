import { db } from "@/db";

export type JuzStart = { juz: number; surah: number; ayah: number; englishName: string };

let cache: JuzStart[] | null = null;

// The first ayah of each of the 30 juz.
export function juzStarts(): JuzStart[] {
  if (cache) return cache;
  cache = db.getAllSync<JuzStart>(
    `SELECT a.juz, a.surah, a.ayah, s.englishName FROM ayahs a JOIN surahs s ON s.number = a.surah
     WHERE a.rowid IN (SELECT rowid FROM (SELECT rowid, ROW_NUMBER() OVER (PARTITION BY juz ORDER BY surah, ayah) rn FROM ayahs) WHERE rn = 1)
     ORDER BY a.juz`
  );
  return cache;
}

// A stable "random" juz for the given day: the same juz all day, a different one each day.
export function juzOfDay(d = new Date()): JuzStart | null {
  const rows = juzStarts();
  if (!rows.length) return null;
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  const idx = (dayOfYear * 7 + d.getFullYear()) % rows.length;
  return rows[idx];
}

export function juzRoute(j: JuzStart) {
  return `/surah/${j.surah}?ayah=${j.ayah}`;
}
