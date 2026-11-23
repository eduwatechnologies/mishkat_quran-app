import { db } from "@/db";
import { getQuran } from "@/api/quranApi";
import { useSettings } from "@/store/settings";

export async function changeTranslation(edition: string, onStep?: (m: string) => void) {
  onStep?.("Downloading translation…");
  const q = await getQuran(edition);
  onStep?.("Saving…");
  db.withTransactionSync(() => {
    for (const s of q.surahs)
      for (const a of s.ayahs)
        db.runSync("UPDATE ayahs SET translation = ? WHERE surah = ? AND ayah = ?", [a.text, s.number, a.numberInSurah]);
  });
  useSettings.getState().update({ translation: edition });
}
