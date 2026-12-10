import { useEffect, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { db } from "@/db";

type Hit = { surah: number; ayah: number; translation: string; englishName: string };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function Highlight({ text, q }: { text: string; q: string }) {
  const parts = text.split(new RegExp(`(${esc(q)})`, "ig"));
  return (
    <Text className="text-[#2F4F41] text-sm leading-5">
      {parts.map((p, i) => (p.toLowerCase() === q.toLowerCase() ? <Text key={i} className="bg-[#BDEBD0] font-semibold text-ink">{p}</Text> : p))}
    </Text>
  );
}

export default function Search() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 3) return setHits([]);
    const id = setTimeout(() => {
      setHits(
        db.getAllSync<Hit>(
          `SELECT a.surah, a.ayah, a.translation, s.englishName FROM ayahs a JOIN surahs s ON s.number = a.surah
           WHERE a.translation LIKE ? ORDER BY a.surah, a.ayah LIMIT 50`,
          [`%${term}%`]
        )
      );
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  const ref = q.trim().match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/); // jump to "2:255"
  const term = q.trim();

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <TextInput
          autoFocus value={q} onChangeText={setQ} placeholder="Search the translation, or type 2:255"
          placeholderTextColor="#4F6B5D" returnKeyType="search"
          className="flex-1 h-11 rounded-2xl bg-white/80 border border-line px-4 text-ink"
        />
      </View>
      {ref && (
        <Pressable onPress={() => router.push(`/surah/${Number(ref[1])}?ayah=${Number(ref[2])}`)} className="mx-4 mt-3 rounded-2xl bg-deep px-4 py-3.5">
          <Text className="text-white font-semibold">Go to {ref[1]}:{ref[2]}</Text>
        </Pressable>
      )}
      <FlatList
        data={hits}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(h) => `${h.surah}:${h.ayah}`}
        contentContainerStyle={{ paddingVertical: 12 }}
        ListEmptyComponent={term.length >= 3 && !ref ? <Text className="text-muted text-center mt-10">No results</Text> : null}
        renderItem={({ item: h }) => (
          <Pressable onPress={() => router.push(`/surah/${h.surah}?ayah=${h.ayah}`)} className="mx-4 mb-2 rounded-2xl bg-white/75 border border-line p-3.5">
            <Text className="text-brand text-xs font-bold mb-1">{h.englishName} · {h.surah}:{h.ayah}</Text>
            <Highlight text={h.translation} q={term} />
          </Pressable>
        )}
      />
    </Screen>
  );
}
