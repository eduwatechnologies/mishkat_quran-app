import { useEffect, useState } from "react";
import { getKv, setKv } from "@/db";

// Read from the local cache first; otherwise fetch once and store.
export function useCached<T>(key: string, fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(() => {
    const c = getKv(key);
    return c ? (JSON.parse(c) as T) : null;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data) return;
    let off = false;
    fetcher()
      .then((d) => { setKv(key, JSON.stringify(d)); if (!off) setData(d); })
      .catch((e) => { if (!off) setError(e?.message ?? "Failed to load"); });
    return () => { off = true; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return { data, error, loading: !data && !error };
}
