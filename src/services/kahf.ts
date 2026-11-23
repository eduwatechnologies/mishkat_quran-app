import { AppState } from "react-native";
import { dateKey } from "@/api/islamic";
import { getKv, setKv } from "@/db";
import { usePlayer } from "./audio";
import { useSettings } from "@/store/settings";

const KAHF_SURAH = 18;
const FIRED_KEY = "kahf:fired";
const CHECK_MS = 30000;

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Starts Surah Al-Kahf at the configured time on Fridays and stops it at the end time.
// Runs from a timer while the app is alive and on every return to the foreground; a
// per-day flag makes sure it starts at most once for the same Friday.
export function evaluateKahf(now = new Date()) {
  const s = useSettings.getState();
  if (!s.kahfEnabled) return;
  if (now.getDay() !== 5) return; // Friday
  const cur = now.getHours() * 60 + now.getMinutes();
  const start = toMinutes(s.kahfStart);
  const end = toMinutes(s.kahfEnd);
  const player = usePlayer.getState();
  const onKahf = player.surah === KAHF_SURAH;

  // Stop at the end time if Al-Kahf is still playing.
  if (cur >= end) {
    if (onKahf && player.playing) player.toggle();
    return;
  }
  if (cur < start) return;
  if (getKv(FIRED_KEY) === dateKey(now)) return;
  if (player.playing) return; // don't interrupt whatever the user is listening to
  setKv(FIRED_KEY, dateKey(now));
  player.playSurah(KAHF_SURAH).catch(() => {});
}

let timer: ReturnType<typeof setInterval> | null = null;

export function startKahfWatch() {
  if (timer) return;
  evaluateKahf();
  timer = setInterval(() => evaluateKahf(), CHECK_MS);
  AppState.addEventListener("change", (state) => { if (state === "active") evaluateKahf(); });
}
