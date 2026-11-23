import { useEffect, useState } from "react";
import { getKv, setKv } from "@/db";
import { AudioEdition, getAudioEditions } from "@/api/quranApi";

export function useReciters() {
  const [list, setList] = useState<AudioEdition[]>(() => {
    const c = getKv("reciters");
    return c ? JSON.parse(c) : [];
  });
  useEffect(() => {
    if (list.length) return;
    getAudioEditions().then((l) => { setKv("reciters", JSON.stringify(l)); setList(l); }).catch(() => {});
  }, [list.length]);
  return list;
}
