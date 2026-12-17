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
  dailyHadith: boolean;                       // deliver a hadith every morning
  hadithHour: number;                         // "HH:00" reminder hour
};

const DEFAULTS: Settings = {
  translation: "en.sahih",
  method: 3,
  school: 0,
  arabicSize: 30,
  showTranslation: true,
  mushafMode: false,
  notify: false,
  notifyPrayers: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true },
  prayerOverrides: {},
  readingReminder: false,
  readingHour: 20,
  fridayReminder: false,
  kahfEnabled: false,
  kahfStart: "06:00",
  kahfEnd: "07:00",
  ayahOfDay: false,
  ayahHour: 9,
  dailyHadith: false,
  hadithHour: 6,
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
