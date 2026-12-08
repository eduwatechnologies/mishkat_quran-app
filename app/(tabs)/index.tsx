import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { Mosque } from "@/components/Mosque";
import { TodayCards } from "@/components/TodayCards";
import { DailyGoalCard } from "@/components/DailyGoalCard";
import { HabitTodayCard } from "@/components/HabitTodayCard";
import { PRAYERS, usePrayerTimes } from "@/hooks/usePrayerTimes";
import { db, getKv } from "@/db";
import { juzOfDay, juzRoute } from "@/services/juz";

// Display times in the West African 12-hour format, e.g. "5:30 PM".
const fmt12 = (d: Date) => {
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export default function Home() {
  const { timings, hijri, next, remainingMs, statusOf, error } = usePrayerTimes();
  const [last, setLast] = useState<{ surah: number; ayah: number; name: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      const raw = getKv("last_read");
      if (!raw) return setLast(null);
      const { surah, ayah } = JSON.parse(raw);
      const s = db.getFirstSync<{ englishName: string }>("SELECT englishName FROM surahs WHERE number = ?", [surah]);
      setLast({ surah, ayah, name: s?.englishName ?? `Surah ${surah}` });
    }, [])
  );

  const date = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  const juz = juzOfDay();

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="px-5 pt-4 pb-3 flex-row items-center">
          <View className="flex-1">
            <Text className="text-muted text-xs">{date}{hijri ? ` · ${hijri}` : ""}</Text>
            <Text className="text-ink text-2xl font-bold">Assalamu Alaikum</Text>
          </View>
          <Pressable onPress={() => router.push("/settings")} accessibilityLabel="Settings" className="h-11 w-11 items-center justify-center rounded-full bg-white/75">
            <Ionicons name="settings-outline" size={22} color="#0B3B27" />
          </Pressable>
        </View>

        <LinearGradient colors={["#6BE8A4", "#34D07F"]} style={{ marginHorizontal: 16, borderRadius: 28, padding: 20, overflow: "hidden" }}>
          <View style={{ position: "absolute", right: 6, top: 14 }}><Mosque /></View>
          <Text className="text-[#08301F] text-[11px] font-bold tracking-wider">
            NEXT PRAYER · {next ? next.name.toUpperCase() : "…"}
          </Text>
          <Text className="text-[#08301F] text-6xl font-bold">
            {next ? fmt12(next.at) : "--:--"}
          </Text>
          <View className="self-start rounded-2xl bg-white/65 px-3.5 py-1.5 mt-1">
            <Text className="text-[#08301F] text-[13px] font-semibold">
              {next ? `in ${Math.max(1, Math.round(remainingMs / 60000))} min` : error ? "Offline" : "Loading…"}
            </Text>
          </View>

          <View className="mt-6">
            <View className="absolute left-[10%] right-[10%] top-[7px] h-[2px] bg-[#08301F]/30" />
            <View className="flex-row">
              {PRAYERS.map((p) => {
                const st = timings ? statusOf(p) : "upcoming";
                return (
                  <View key={p} className="flex-1 items-center">
                    <View className="h-4 justify-center">
                      {st === "next" ? (
                        <View className="h-4 w-4 rounded-full bg-white border-4 border-ink" />
                      ) : (
                        <View className={`h-2.5 w-2.5 rounded-full ${st === "done" ? "bg-ink" : "bg-white/80"}`} />
                      )}
                    </View>
                    <Text className={`mt-1.5 text-xs text-[#145337] ${st === "next" ? "font-bold" : "font-medium"}`}>{p}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </LinearGradient>

        <DailyGoalCard />

        <HabitTodayCard />

        <Pressable
          onPress={() => router.push(last ? `/surah/${last.surah}?ayah=${last.ayah}` : "/surah/1")}
          className="mx-4 mt-3 flex-row items-center rounded-3xl bg-[#FDEBD3] p-4"
        >
          <View className="flex-1">
            <Text className="text-[#8A4B0F] text-[11px] font-bold tracking-wide">{last ? "LAST READ" : "START READING"}</Text>
            <Text className="text-[#3A2A1A] text-[17px] font-bold">{last ? `${last.name} · Ayah ${last.ayah}` : "Al-Fatihah"}</Text>
          </View>
          <View className="rounded-2xl bg-ink px-5 py-3"><Text className="text-white font-semibold">{last ? "Resume" : "Open"}</Text></View>
        </Pressable>

        {juz && (
          <Pressable onPress={() => router.push(juzRoute(juz))} className="mx-4 mt-3 flex-row items-center rounded-3xl bg-[#0B3B27] p-4">
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl bg-[#12432F]">
              <Text className="text-[#7BE3AC] text-[15px] font-bold">{juz.juz}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-[#7BE3AC] text-[11px] font-bold tracking-wide">TODAY'S JUZ · {juz.juz}/30</Text>
              <Text className="text-[#E9FBF1] text-base font-semibold mt-0.5">Read Juz {juz.juz}</Text>
              <Text className="text-[#BFE3CF] text-[13px]">Starts at {juz.englishName} {juz.surah}:{juz.ayah}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#7BE3AC" />
          </Pressable>
        )}

        <TodayCards />
      </ScrollView>
    </Screen>
  );
}
