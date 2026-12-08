import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { getMonthTimings } from "@/api/aladhan";
import { dateKey } from "@/api/islamic";
import { db, getKv, setKv } from "@/db";
import { getCoords } from "./location";
import { dailyGoal } from "./plan";
import { juzOfDay, juzRoute } from "./juz";
import { listHabits } from "./habits";
import { useSettings } from "@/store/settings";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

const NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const ADHAN_SOUND = (Constants.expoConfig?.extra?.adhanSound as string | null | undefined) ?? null;
const ADHAN_CHANNEL = ADHAN_SOUND ? "adhan-custom" : "adhan";

export async function monthTimings(lat: number, lng: number, year: number, month: number, method: number, school: number) {
  const key = `cal:${year}-${month}:${lat.toFixed(1)},${lng.toFixed(1)}:${method}:${school}`;
  const cached = getKv(key);
  if (cached) return JSON.parse(cached) as Record<string, Record<string, string>>;
  const data = await getMonthTimings(lat, lng, year, month, method, school);
  setKv(key, JSON.stringify(data));
  return data;
}

function ayahOfDay(d: Date) {
  const doy = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  const rowid = ((doy * 37 + d.getFullYear() * 13) % 6236) + 1;
  return db.getFirstSync<{ surah: number; ayah: number; translation: string; englishName: string }>(
    `SELECT a.surah, a.ayah, a.translation, s.englishName FROM ayahs a JOIN surahs s ON s.number = a.surah WHERE a.rowid = ?`, [rowid]
  );
}

// Rebuilds every scheduled notification. Call on app start and whenever a notification setting changes.
export async function scheduleAll(askPermission = false): Promise<"off" | "denied" | "ok"> {
  const s = useSettings.getState();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const habitReminders = listHabits().filter((h) => h.reminderTime);
  if (!(s.notify || s.readingReminder || s.fridayReminder || s.ayahOfDay || s.morningJuz || habitReminders.length)) return "off";

  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && askPermission) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return "denied";

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", { name: "Reminders", importance: Notifications.AndroidImportance.HIGH });
    await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL, {
      name: "Prayer times", importance: Notifications.AndroidImportance.MAX, ...(ADHAN_SOUND ? { sound: ADHAN_SOUND } : {}),
    });
  }
  const T = Notifications.SchedulableTriggerInputTypes;

  // repeating reminders (no refresh needed)
  if (s.readingReminder) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Time for your Quran", body: `Your goal today is ${dailyGoal()} pages. Even a little counts.`, data: { route: "/plan" } },
      trigger: { type: T.DAILY, hour: s.readingHour, minute: 0, channelId: "reminders" },
    });
  }
  if (s.fridayReminder) {
    const [fh, fm] = s.kahfStart.split(":").map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: "Jumuʿah Mubārak", body: "Read Surah Al-Kahf and send blessings upon the Prophet ﷺ today.", data: { route: "/surah/18" } },
      trigger: { type: T.WEEKLY, weekday: 6, hour: fh, minute: fm, channelId: "reminders" },
    });
  }
  // habit reminders (repeating). weekday is 1 = Sunday … 7 = Saturday.
  for (const h of habitReminders) {
    const [hh, mm] = h.reminderTime!.split(":").map(Number);
    const content = { title: h.name, body: "A moment for your habit.", data: { route: `/habit/${encodeURIComponent(h.id)}` } };
    const when =
      h.frequency.kind === "daily" ? [null]
      : h.frequency.kind === "weekly" ? [h.frequency.day]
      : h.frequency.days;
    for (const day of when) {
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: day === null
          ? { type: T.DAILY, hour: hh, minute: mm, channelId: "reminders" }
          : { type: T.WEEKLY, weekday: day + 1, hour: hh, minute: mm, channelId: "reminders" },
      });
    }
  }

  // next 7 days: prayer times + ayah of the day
  let coords: { lat: number; lng: number } | null = null;
  const months = new Map<string, Record<string, Record<string, string>>>();
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);

    if (s.ayahOfDay) {
      const a = ayahOfDay(d);
      const at = new Date(d); at.setHours(s.ayahHour, 0, 0, 0);
      if (a && at > now) {
        await Notifications.scheduleNotificationAsync({
          content: { title: `Ayah of the day · ${a.englishName} ${a.surah}:${a.ayah}`, body: a.translation.length > 160 ? `${a.translation.slice(0, 157)}…` : a.translation, data: { route: `/surah/${a.surah}?ayah=${a.ayah}` } },
          trigger: { type: T.DATE, date: at, channelId: "reminders" },
        });
      }
    }

    if (s.morningJuz) {
      const j = juzOfDay(d);
      const at = new Date(d); at.setHours(s.juzHour, 0, 0, 0);
      if (j && at > now) {
        await Notifications.scheduleNotificationAsync({
          content: { title: `Your morning Juz · ${j.juz}/30`, body: `Read Juz ${j.juz}, starting at ${j.englishName} ${j.surah}:${j.ayah}.`, data: { route: juzRoute(j) } },
          trigger: { type: T.DATE, date: at, channelId: "reminders" },
        });
      }
    }

    if (s.notify) {
      coords = coords ?? (await getCoords());
      const mk = `${d.getFullYear()}-${d.getMonth() + 1}`;
      if (!months.has(mk)) months.set(mk, await monthTimings(coords.lat, coords.lng, d.getFullYear(), d.getMonth() + 1, s.method, s.school));
      const t = months.get(mk)![dateKey(d)] ?? {};
      for (const name of NAMES) {
        const hhmm = s.prayerOverrides[name] ?? t[name];
        if (!s.notifyPrayers[name] || !hhmm) continue;
        const [h, m] = hhmm.split(":").map(Number);
        const at = new Date(d); at.setHours(h, m, 0, 0);
        if (at <= now) continue;
        await Notifications.scheduleNotificationAsync({
          content: { title: `${name} time`, body: `It's time for ${name} prayer.`, sound: ADHAN_SOUND ?? true, data: { route: "/(tabs)/salah" } },
          trigger: { type: T.DATE, date: at, channelId: ADHAN_CHANNEL },
        });
      }
    }
  }
  return "ok";
}
