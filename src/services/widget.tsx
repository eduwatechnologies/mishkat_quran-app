import React from "react";
import { Platform } from "react-native";
import { requestWidgetUpdate } from "react-native-android-widget";
import { dateKey } from "@/api/islamic";
import { setKv } from "@/db";
import { useSettings } from "@/store/settings";
import { NextPrayerWidget } from "@/widget/NextPrayerWidget";
import { TimesByDate, computeWidgetData } from "@/widget/logic";
import { getCoords } from "./location";
import { monthTimings } from "./notifications";

const NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

// Saves the next few days of prayer times for the widget and redraws it. Call on app start and after prayer settings change.
export async function refreshWidget() {
  if (Platform.OS !== "android") return;
  const s = useSettings.getState();
  const { lat, lng } = await getCoords();
  const times: TimesByDate = {};
  const now = new Date();
  for (let i = 0; i < 4; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const month = await monthTimings(lat, lng, d.getFullYear(), d.getMonth() + 1, s.method, s.school);
    const key = dateKey(d);
    const row = month[key];
    if (row) {
      const merged = { ...row };
      for (const n of NAMES) if (s.prayerOverrides[n]) merged[n] = s.prayerOverrides[n];
      times[key] = merged;
    }
  }
  setKv("widget:times", JSON.stringify(times));
  await requestWidgetUpdate({
    widgetName: "NextPrayer",
    renderWidget: () => <NextPrayerWidget data={computeWidgetData(times)} />,
  });
}
