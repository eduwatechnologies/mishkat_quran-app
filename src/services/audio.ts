import { create } from "zustand";
import { AudioPlayer, AudioStatus, createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { getSurahAudio } from "@/api/quranApi";
import { db, getKv, setKv } from "@/db";
import { isDownloaded, localUri } from "./audioFiles";

export const DEFAULT_RECITER = "ar.alafasy";

// [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
// import { COMBINED_AUDIO_EDITIONS } from "@/api/quranApi";
/*
export const DEFAULT_COMBINED_RECITER = "en.misharyrashidalafasyenglishtranslationsaheehibrahimwalk";

// Combined editions bundle the Arabic recitation and its English translation into a
// single file per ayah, so they can't be paired with an arbitrary reciter. These maps
// let the "read the translation after each ayah" toggle swap between a plain reciter
// and its combined counterpart.
const COMBINED_SET = new Set(COMBINED_AUDIO_EDITIONS.map((e) => e.identifier));
const BASE_TO_COMBINED: Record<string, string> = {
  "ar.alafasy": "en.misharyrashidalafasyenglishtranslationsaheehibrahimwalk",
  "ar.misharyrashidalafasy": "en.misharyrashidalafasyenglishtranslationsaheehibrahimwalk",
  "ar.muhammadayyub": "en.muhammadayyubenglishtranslationmuhsinkhanmikaalwaters",
  "ar.abdurrahmaansudais": "en.sudaisandshuraymenglishtranslationpickthallaslamathar",
  "ar.saoodshuraym": "en.sudaisandshuraymenglishtranslationpickthallaslamathar",
  "ar.sudaisshuraymnaeemsultan": "en.sudaisandshuraymenglishtranslationpickthallaslamathar",
};

export const isCombinedEdition = (id: string) => COMBINED_SET.has(id);
*/

type Track = { ayah: number; url: string };

type PlayerState = {
  surah: number | null;
  reciter: string;
  tracks: Track[];
  index: number;
  playing: boolean;
  loading: boolean;
  position: number;
  duration: number;
  repeat: boolean;
  error: string | null;
  init: () => void;
  playSurah: (surah: number, startAyah?: number) => Promise<void>;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  setReciter: (id: string) => Promise<void>;
  // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
  // toggleTranslationAudio: () => Promise<void>;
  toggleRepeat: () => void;
};

let player: AudioPlayer | null = null;
// A track's end can be reported more than once, which would advance twice and skip an
// ayah. We stay in "switching" until the newly loaded track actually starts playing, and
// ignore finish events for a short window after one has been handled.
let switching = false;
let lastFinishAt = 0;

function ensurePlayer() {
  if (!player) {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix", interruptionModeAndroid: "doNotMix" }).catch(() => {});
    player = createAudioPlayer();
    player.addListener("playbackStatusUpdate", (s: AudioStatus) => {
      usePlayer.setState({ playing: s.playing, position: s.currentTime, duration: s.duration });
      if (s.didJustFinish) { if (!switching) onFinish(); return; }
      if (switching && s.playing) switching = false;
    });
  }
  return player;
}

let lockActive = false;
function updateLockScreen(p: AudioPlayer, ayah: number) {
  const { surah, reciter } = usePlayer.getState();
  if (surah == null) return;
  const name = db.getFirstSync<{ englishName: string }>("SELECT englishName FROM surahs WHERE number = ?", [surah])?.englishName ?? `Surah ${surah}`;
  const rc = getKv("reciters");
  const reciterName = (rc ? (JSON.parse(rc) as { identifier: string; englishName: string }[]).find((r) => r.identifier === reciter)?.englishName : null)
    // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
    // ?? COMBINED_AUDIO_EDITIONS.find((e) => e.identifier === reciter)?.englishName
    ?? reciter;
  const meta = { title: `${name} · Ayah ${ayah}`, artist: reciterName, albumTitle: "Quran" };
  if (!lockActive) { p.setActiveForLockScreen(true, meta, { showSeekBackward: false, showSeekForward: false }); lockActive = true; }
  else p.updateLockScreenMetadata(meta);
}

function load(i: number) {
  const t = usePlayer.getState().tracks[i];
  if (!t) return;
  switching = true;
  usePlayer.setState({ index: i, position: 0 });
  const p = ensurePlayer();
  const { reciter, surah } = usePlayer.getState();
  p.replace({ uri: surah != null && isDownloaded(reciter, surah) ? localUri(reciter, surah, t.ayah) : t.url });
  p.play();
  updateLockScreen(p, t.ayah);
}

function onFinish() {
  const now = Date.now();
  if (now - lastFinishAt < 700) return; // duplicate finish event for the same track
  lastFinishAt = now;
  const { repeat, index, tracks } = usePlayer.getState();
  if (repeat) load(index);
  else if (index < tracks.length - 1) load(index + 1);
  else { switching = false; usePlayer.setState({ playing: false }); }
}

export async function fetchTracks(surah: number, reciter: string): Promise<Track[]> {
  const key = `audio:${reciter}:${surah}`;
  const cached = getKv(key);
  if (cached) return JSON.parse(cached);
  const data = await getSurahAudio(surah, reciter);
  const tracks = data.ayahs.map((a) => ({ ayah: a.numberInSurah, url: a.audio }));
  setKv(key, JSON.stringify(tracks));
  return tracks;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  surah: null, reciter: DEFAULT_RECITER, tracks: [], index: 0,
  playing: false, loading: false, position: 0, duration: 0, repeat: false, error: null,

  init: () => set({ reciter: getKv("reciter") ?? DEFAULT_RECITER }),

  playSurah: async (surah, startAyah = 1) => {
    set({ loading: true, error: null });
    try {
      const tracks = await fetchTracks(surah, get().reciter);
      const i = Math.max(0, tracks.findIndex((t) => t.ayah === startAyah));
      set({ surah, tracks, loading: false });
      load(i);
    } catch (e: any) {
      set({ loading: false, error: "Couldn't load audio. Check your internet." });
    }
  },

  toggle: () => {
    const p = ensurePlayer();
    if (get().tracks.length === 0) return;
    // Treat the player as playing if either the native player or the mirrored store
    // field says so. The mirror only updates on the status listener (up to 500ms late),
    // and the native flag can lag while a remote stream buffers, so checking both stops
    // a pause tap from falling through and re-starting playback.
    if (p.playing || get().playing) {
      p.pause();
      set({ playing: false });
    } else if (get().duration === 0) {
      load(get().index);
    } else {
      p.play();
      set({ playing: true });
    }
  },

  next: () => { const { index, tracks } = get(); if (index < tracks.length - 1) load(index + 1); },
  prev: () => { const { index } = get(); if (index > 0) load(index - 1); },

  setReciter: async (id) => {
    setKv("reciter", id);
    // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
    // if (!isCombinedEdition(id)) setKv("baseReciter", id);
    const { surah, tracks, index } = get();
    set({ reciter: id });
    if (surah != null) await get().playSurah(surah, tracks[index]?.ayah ?? 1);
  },

  // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
  // "Read the translation after each ayah": swap between the plain reciter and the
  // combined Arabic + English edition (used when the current reciter has one).
  /*
  toggleTranslationAudio: async () => {
    const current = get().reciter;
    if (isCombinedEdition(current)) {
      const base = getKv("baseReciter") ?? DEFAULT_RECITER;
      await get().setReciter(isCombinedEdition(base) ? DEFAULT_RECITER : base);
    } else {
      setKv("baseReciter", current);
      await get().setReciter(BASE_TO_COMBINED[current] ?? DEFAULT_COMBINED_RECITER);
    }
  },
  */

  toggleRepeat: () => set((s) => ({ repeat: !s.repeat })),
}));
