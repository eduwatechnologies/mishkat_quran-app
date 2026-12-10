import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { db } from "@/db";

type Mark = { surah: number; ayah: number; arabic: string; translation: string; englishName: string };

export default function Bookmarks() {
  const [marks, setMarks] = useState<Mark[]>([]);
  const load = useCallback(() => {
    setMarks(
      db.getAllSync<Mark>(
        `SELECT b.surah, b.ayah, a.arabic, a.translation, s.englishName FROM bookmarks b
         JOIN ayahs a ON a.surah = b.surah AND a.ayah = b.ayah JOIN surahs s ON s.number = b.surah ORDER BY b.createdAt DESC`
      )
    );
  }, []);
  useFocusEffect(load);

  const remove = (m: Mark) => { db.runSync("DELETE FROM bookmarks WHERE surah = ? AND ayah = ?", [m.surah, m.ayah]); load(); };

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">Saved</Text>
        <View className="w-11" />
      </View>
      <FlatList
        data={marks}
        keyExtractor={(m) => `${m.surah}:${m.ayah}`}
        contentContainerStyle={{ paddingVertical: 12 }}
        ListEmptyComponent={<Text className="text-muted text-center mt-16 px-8">Tap the bookmark icon on any ayah to save it here.</Text>}
        renderItem={({ item: m }) => (
          <Pressable onPress={() => router.push(`/surah/${m.surah}?ayah=${m.ayah}`)} className="mx-4 mb-2.5 rounded-[20px] bg-white/75 border border-line p-4">
            <View className="flex-row items-center">
              <Text className="flex-1 text-brand text-xs font-bold">{m.englishName} · {m.surah}:{m.ayah}</Text>
              <Pressable onPress={() => remove(m)} accessibilityLabel="Remove bookmark" className="h-9 w-9 items-center justify-center"><Ionicons name="trash-outline" size={19} color="#4F6B5D" /></Pressable>
            </View>
            <Text numberOfLines={2} className="font-amiri text-2xl leading-[48px] text-ink text-right" style={{ writingDirection: "rtl" }}>{m.arabic}</Text>
            <Text numberOfLines={2} className="text-[#2F4F41] text-sm mt-1">{m.translation}</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}
