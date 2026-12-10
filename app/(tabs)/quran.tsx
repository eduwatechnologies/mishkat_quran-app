import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { db, getKv, SurahRow } from "@/db";

type JuzRow = { juz: number; surah: number; ayah: number; englishName: string };
type Tab = "surah" | "juz";

export default function Quran() {
  const [tab, setTab] = useState<Tab>("surah");
  const surahs = useMemo(() => db.getAllSync<SurahRow>("SELECT * FROM surahs ORDER BY number"), []);
  const juzs = useMemo(
    () =>
      db.getAllSync<JuzRow>(
        `SELECT a.juz, a.surah, a.ayah, s.englishName FROM ayahs a JOIN surahs s ON s.number = a.surah
         WHERE a.rowid IN (SELECT rowid FROM (SELECT rowid, ROW_NUMBER() OVER (PARTITION BY juz ORDER BY surah, ayah) rn FROM ayahs) WHERE rn = 1)
         ORDER BY a.juz`
      ),
    []
  );
  const raw = getKv("last_read");
  const last = raw ? (JSON.parse(raw) as { surah: number; ayah: number }) : null;
  const lastName = last ? surahs.find((s) => s.number === last.surah)?.englishName : null;

  return (
    <Screen>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.push("/bookmarks")} accessibilityLabel="Saved ayahs" className="h-11 w-11 items-center justify-center"><Ionicons name="bookmark-outline" size={22} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-ink text-[15px] font-bold tracking-widest text-center">QURAN</Text>
        <Pressable onPress={() => router.push("/search")} accessibilityLabel="Search" className="h-11 w-11 items-center justify-center"><Ionicons name="search-outline" size={22} color="#0B3B27" /></Pressable>
      </View>

      <Pressable
        onPress={() => router.push(last ? `/surah/${last.surah}?ayah=${last.ayah}` : "/surah/1")}
        className="mx-5 mt-3 rounded-[22px] bg-deep p-5"
      >
        <Text className="text-white text-[13px] font-medium">Last Read</Text>
        <Text className="text-white text-2xl font-bold">{lastName ?? "Al-Fatihah"}</Text>
        <Text className="text-white text-xs">Ayah No: {last?.ayah ?? 1}</Text>
      </Pressable>

      <View className="flex-row items-center justify-between px-5 pt-4 pb-1.5">
        <Text className="text-ink text-xl font-bold">Al Quran</Text>
        <View className="flex-row rounded-full bg-[#E1F4E9] p-0.5">
          {(["surah", "juz"] as Tab[]).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} className={`rounded-2xl px-4 py-2.5 ${tab === t ? "bg-[#BDEBD0]" : ""}`}>
              <Text className={`text-[13px] font-semibold ${tab === t ? "text-brand" : "text-muted"}`}>{t === "surah" ? "Surah" : "Juz"}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === "surah" ? (
        <FlatList
          data={surahs}
          keyExtractor={(s) => String(s.number)}
          renderItem={({ item: s }) => (
            <Pressable onPress={() => router.push(`/surah/${s.number}`)} className="flex-row items-center px-5 py-3.5">
              <View className="h-[38px] w-[38px] rounded-full bg-tint items-center justify-center mr-3.5">
                <Text className="text-brand text-[13px] font-semibold">{String(s.number).padStart(2, "0")}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-ink text-base font-semibold">{s.englishName}</Text>
                <Text className="text-muted text-xs">{s.ayahCount} Ayahs · {s.revelationType}</Text>
              </View>
              <Text className="font-amiri text-2xl text-ink">{s.name.replace("سُورَةُ ", "")}</Text>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={juzs}
          keyExtractor={(j) => String(j.juz)}
          renderItem={({ item: j }) => (
            <Pressable onPress={() => router.push(`/surah/${j.surah}?ayah=${j.ayah}`)} className="flex-row items-center px-5 py-3.5">
              <View className="h-[38px] w-[38px] rounded-full bg-tint items-center justify-center mr-3.5">
                <Text className="text-brand text-[13px] font-semibold">{j.juz}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-ink text-base font-semibold">Juz {j.juz}</Text>
                <Text className="text-muted text-xs">Starts at {j.englishName} {j.surah}:{j.ayah}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}
