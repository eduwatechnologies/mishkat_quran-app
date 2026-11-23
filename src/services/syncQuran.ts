import { db, setKv } from "@/db";
import { ARABIC_EDITION, TRANSLATION_EDITION, getQuran } from "@/api/quranApi";

// In alquran.cloud, ayah 1 of most surahs has the Bismillah glued to its text.
// We strip the first 4 words (the Bismillah) and show it as a header instead.
// Surah 1 counts it as ayah 1 (keep it); Surah 9 has none.
function stripBismillah(surah: number, ayah: number, text: string) {
  if (ayah !== 1 || surah === 1 || surah === 9) return text;
  const words = text.trim().split(/\s+/);
  return words.length > 4 ? words.slice(4).join(" ") : text;
}

export async function syncQuran(onStep?: (msg: string) => void) {
  onStep?.("Downloading the Quran text…");
  const [ar, tr] = await Promise.all([getQuran(ARABIC_EDITION), getQuran(TRANSLATION_EDITION)]);

  onStep?.("Saving to your phone…");
  db.withTransactionSync(() => {
    ar.surahs.forEach((s, i) => {
      db.runSync("INSERT OR REPLACE INTO surahs VALUES (?,?,?,?,?,?)", [
        s.number, s.name, s.englishName, s.englishNameTranslation, s.ayahs.length, s.revelationType,
      ]);
      s.ayahs.forEach((a, j) => {
        db.runSync("INSERT OR REPLACE INTO ayahs VALUES (?,?,?,?,?,?)", [
          s.number, a.numberInSurah, a.juz, a.page,
          stripBismillah(s.number, a.numberInSurah, a.text),
          tr.surahs[i].ayahs[j].text,
        ]);
      });
    });
  });
  setKv("synced", "1");
}
