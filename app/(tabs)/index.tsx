import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { Mosque } from "@/components/Mosque";
import { TodayCards } from "@/components/TodayCards";
import { DailyGoalCard } from "@/components/DailyGoalCard";
import { PRAYERS, usePrayerTimes } from "@/hooks/usePrayerTimes";
import { db, getKv } from "@/db";
import { dateKey } from "@/api/islamic";
import { getHadithOfDay } from "@/api/hadith";
import { HadithModal } from "@/components/HadithModal";
import { ShareHadithModal } from "@/components/ShareHadithModal";
import { useCached } from "@/hooks/useCached";

export default function Home() {
  const { timings, hijri, next, remainingMs, statusOf, error } = usePrayerTimes();
  const [last, setLast] = useState<{ surah: number; ayah: number; name: string } | null>(null);
  const [showHadith, setShowHadith] = useState(false);
  const [shareHadith, setShareHadith] = useState(false);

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

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "صباح الخير" : hour < 17 ? "نهارك سعيد" : "مساء الخير";
  const greetingIcon = hour < 12 ? "sunny-outline" : hour < 17 ? "partly-sunny-outline" : "moon-outline";

  const day = dateKey();
  const hadith = useCached(`hadith:${day}`, getHadithOfDay).data;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="px-5 pt-4 pb-3 flex-row items-center">
          <View className="flex-1">
            <Text className="text-muted text-xs">{date}{hijri ? ` · ${hijri}` : ""}</Text>
            <View className="flex-row items-center mt-0.5">
              <Ionicons name={greetingIcon} size={22} color="#0B3B27" />
              <Text className="text-ink text-2xl font-bold ml-2">{greeting}</Text>
            </View>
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
            {next ? next.at.toTimeString().slice(0, 5) : "--:--"}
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
        <Pressable onPress={() => setShowHadith(true)} className="mx-4 mt-3 rounded-3xl bg-[#0B3B27] p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[#7BE3AC] text-[11px] font-bold tracking-wide">HADITH OF THE DAY</Text>
            <View className="flex-row items-center">
              <Text className="text-[#7BE3AC] text-[11px] font-semibold mr-1">Read</Text>
              <Ionicons name="chevron-forward" size={14} color="#7BE3AC" />
            </View>
          </View>
          {!!hadith?.arabic && (
            <Text numberOfLines={1} className="font-amiri text-[19px] leading-9 text-right text-[#E9FBF1] mt-2">{hadith.arabic}</Text>
          )}
          <Text numberOfLines={2} className="text-[#BFE3CF] text-[13px] leading-5 mt-1">
            {hadith?.english ?? "Loading…"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/mosques")}
          className="mx-4 mt-3 flex-row items-center rounded-3xl bg-[#E9FFF3] p-4"
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl bg-[#0B3B27]">
            <Ionicons name="location-outline" size={22} color="#7BE3AC" />
          </View>
          <View className="flex-1">
            <Text className="text-[#008F5A] text-[11px] font-bold tracking-wide">MOSQUE FINDER</Text>
            <Text className="text-ink text-base font-semibold mt-0.5">Find mosques near you</Text>
            <Text className="text-muted text-[13px]">Map, directions & prayer times</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#008F5A" />
        </Pressable>

        <TodayCards />
      </ScrollView>
      <HadithModal
        hadith={hadith}
        visible={showHadith}
        onClose={() => setShowHadith(false)}
        onShare={() => { setShowHadith(false); setShareHadith(true); }}
      />
      <ShareHadithModal hadith={hadith} visible={shareHadith} onClose={() => setShareHadith(false)} />
    </Screen>
  );
}
