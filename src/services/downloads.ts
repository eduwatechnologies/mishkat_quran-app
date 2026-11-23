import * as FS from "expo-file-system/legacy";
import { create } from "zustand";
import { db, setKv } from "@/db";
import { fetchTracks, usePlayer } from "./audio";
import { audioRoot, localUri, surahDir } from "./audioFiles";

type State = {
  progress: Record<string, number>;
  version: number;           // bumped when a download finishes or is removed, so UIs re-check
  error: string | null;
  start: (surah: number) => Promise<void>;
  remove: (surah: number) => Promise<void>;
  clearAll: () => Promise<void>;
};

export const useDownloads = create<State>((set, get) => ({
  progress: {}, version: 0, error: null,

  start: async (surah) => {
    const reciter = usePlayer.getState().reciter;
    const key = `${reciter}:${surah}`;
    if (get().progress[key] !== undefined) return;
    set((s) => ({ error: null, progress: { ...s.progress, [key]: 0 } }));
    try {
      const tracks = await fetchTracks(surah, reciter);
      await FS.makeDirectoryAsync(surahDir(reciter, surah), { intermediates: true }).catch(() => {});
      const queue = [...tracks];
      let done = 0;
      const worker = async () => {
        while (queue.length) {
          const t = queue.shift()!;
          const to = localUri(reciter, surah, t.ayah);
          if (!(await FS.getInfoAsync(to)).exists) await FS.downloadAsync(t.url, to);
          done++;
          set((s) => ({ progress: { ...s.progress, [key]: done / tracks.length } }));
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      setKv(`dl:${reciter}:${surah}`, "1");
    } catch {
      set({ error: "Download failed. Check your internet and try again." });
    } finally {
      set((s) => {
        const progress = { ...s.progress };
        delete progress[key];
        return { progress, version: s.version + 1 };
      });
    }
  },

  remove: async (surah) => {
    const reciter = usePlayer.getState().reciter;
    await FS.deleteAsync(surahDir(reciter, surah), { idempotent: true });
    db.runSync("DELETE FROM kv WHERE key = ?", [`dl:${reciter}:${surah}`]);
    set((s) => ({ version: s.version + 1 }));
  },

  clearAll: async () => {
    await FS.deleteAsync(audioRoot, { idempotent: true });
    db.runSync("DELETE FROM kv WHERE key LIKE 'dl:%'");
    set((s) => ({ version: s.version + 1 }));
  },
}));
