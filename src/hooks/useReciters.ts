import { useEffect, useMemo, useState } from "react";
import { getKv, setKv } from "@/db";
import { AudioEdition, getAudioEditions } from "@/api/quranApi";
// [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
// import { COMBINED_AUDIO_EDITIONS } from "@/api/quranApi";

export function useReciters() {
  const [list, setList] = useState<AudioEdition[]>(() => {
    const c = getKv("reciters");
    return c ? JSON.parse(c) : [];
  });
  useEffect(() => {
    if (list.length) return;
    getAudioEditions().then((l) => { setKv("reciters", JSON.stringify(l)); setList(l); }).catch(() => {});
  }, [list.length]);
  // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
  // The combined (Arabic + English) editions are always appended so they show up even
  // when the cached reciter list predates them.
  // return useMemo(() => [...list, ...COMBINED_AUDIO_EDITIONS], [list]);
  return useMemo(() => list, [list]);
}
