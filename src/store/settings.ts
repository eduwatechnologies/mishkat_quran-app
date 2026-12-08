import { create } from "zustand";
import { getKv, setKv } from "@/db";

export type Settings = {
  translation: string;
  method: number;            // AlAdhan calculation method id
  school: 0 | 1;             // Asr: 0 = Shafi/Maliki/Hanbali, 1 = Hanafi
  arabicSize: number;
  showTranslation: boolean;
  mushafMode: boolean;                       // continuous Quran-page layout (no translation)
  notify: boolean;
  notifyPrayers: Record<string, boolean>;
  prayerOverrides: Record<string, string>;   // prayer name -> "HH:MM" manual override
  readingReminder: boolean;
  readingHour: number;
  fridayReminder: boolean;
  kahfEnabled: boolean;                       // auto read Surah Al-Kahf on Fridays
  kahfStart: string;                          // "HH:MM"
  kahfEnd: string;                            // "HH:MM"
  ayahOfDay: boolean;
  ayahHour: number;
  morningJuz: boolean;                        // read a random Juz every morning
  juzHour: number;                            // "HH:00" reminder hour
  habitGraceDays: number;                     // gentle streaks: grace days allowed per month
};

const DEFAULTS: Settings = {
  translation: "en.sahih",
  method: 3,
  school: 0,
  arabicSize: 30,
  showTranslation: true,
  mushafMode: false,
  // Opt-out by design: every reminder/feature toggle starts ON for new users, who can
  // then disable any of them in Settings. Notification permission is requested at launch.
  notify: true,
  notifyPrayers: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true },
  prayerOverrides: {},
  readingReminder: true,
  readingHour: 20,
  fridayReminder: true,
  kahfEnabled: true,
  kahfStart: "06:00",
  kahfEnd: "07:00",
  ayahOfDay: true,
  ayahHour: 9,
  morningJuz: true,
  juzHour: 6,
  habitGraceDays: 1,
};

type Store = Settings & { load: () => void; update: (p: Partial<Settings>) => void };

export const useSettings = create<Store>((set, get) => ({
  ...DEFAULTS,
  load: () => {
    const raw = getKv("settings");
    if (raw) set({ ...DEFAULTS, ...JSON.parse(raw) });
  },
  update: (p) => {
    set(p);
    const { load, update, ...rest } = get();
    setKv("settings", JSON.stringify(rest));
  },
}));
