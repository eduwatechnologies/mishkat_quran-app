import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, Text, View, ViewToken } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { ShareAyahModal } from "@/components/ShareAyahModal";
import { AyahRow, SurahRow, db, setKv } from "@/db";
import { usePlayer } from "@/services/audio";
import { useSettings } from "@/store/settings";
import { recordPages } from "@/services/plan";
import { DownloadButton } from "@/components/DownloadButton";

export default function Reader() {
  const { id, ayah } = useLocalSearchParams<{ id: string; ayah?: string }>();
  const surahNo = Number(id);
  const surah = db.getFirstSync<SurahRow>("SELECT * FROM surahs WHERE number = ?", [surahNo]);
  const [ayahs] = useState(() => db.getAllSync<AyahRow>("SELECT * FROM ayahs WHERE surah = ? ORDER BY ayah", [surahNo]));
  const [marks, setMarks] = useState<Set<number>>(
    () => new Set(db.getAllSync<{ ayah: number }>("SELECT ayah FROM bookmarks WHERE surah = ?", [surahNo]).map((b) => b.ayah))
  );
  const list = useRef<FlatList<AyahRow>>(null);
  const [share, setShare] = useState<AyahRow | null>(null);

  const { surah: playingSurah, tracks, index, playing, playSurah, toggle } = usePlayer();
  const { arabicSize, showTranslation } = useSettings();
  const playingAyah = playingSurah === surahNo ? tracks[index]?.ayah ?? null : null;

  useEffect(() => {
    const idx = Number(ayah) - 1;
    if (idx > 0) setTimeout(() => list.current?.scrollToIndex({ index: idx, animated: false }), 100);
  }, [ayah]);

  // follow the recitation
  useEffect(() => {
    if (playingAyah) list.current?.scrollToIndex({ index: playingAyah - 1, animated: true, viewPosition: 0.2 });
  }, [playingAyah]);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const first = viewableItems[0]?.item as AyahRow | undefined;
    if (first) setKv("last_read", JSON.stringify({ surah: first.surah, ayah: first.ayah }));
    recordPages(viewableItems.map((v) => (v.item as AyahRow).page));
  }).current;

  const toggleMark = useCallback((n: number) => {
    setMarks((prev) => {
      const next = new Set(prev);
      if (next.has(n)) { next.delete(n); db.runSync("DELETE FROM bookmarks WHERE surah = ? AND ayah = ?", [surahNo, n]); }
      else { next.add(n); db.runSync("INSERT OR REPLACE INTO bookmarks VALUES (?,?,?)", [surahNo, n, Date.now()]); }
      return next;
    });
  }, [surahNo]);

  const hasBismillah = surahNo !== 1 && surahNo !== 9;

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pb-2 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <View className="w-11" />
        <View className="flex-1 items-center">
          <Text className="text-ink text-[17px] font-bold">{surah?.englishName}</Text>
          <Text className="text-muted text-xs">{surah?.ayahCount} Ayahs · Juz {ayahs[0]?.juz}</Text>
        </View>
        <DownloadButton surah={surahNo} />
        <Pressable onPress={() => playSurah(surahNo, 1)} accessibilityLabel="Play surah" className="h-11 w-11 items-center justify-center">
          <Ionicons name="play-circle-outline" size={28} color="#0F7A49" />
        </Pressable>
      </View>

      <FlatList
        ref={list}
        data={ayahs}
        extraData={`${playingAyah}-${playing}`}
        keyExtractor={(a) => String(a.ayah)}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        onScrollToIndexFailed={(info) => list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false })}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          hasBismillah ? (
            <Text className="font-amiri text-ink text-center py-2" style={{ fontSize: arabicSize, lineHeight: arabicSize * 2 }}>بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</Text>
          ) : null
        }
        renderItem={({ item: a }) => {
          const isPlaying = playingAyah === a.ayah;
          return (
            <View className={`mx-4 mb-2.5 rounded-[20px] border px-4 pt-3.5 pb-1 ${isPlaying ? "bg-tint border-deep" : "bg-white/75 border-line"}`}>
              <Text className="font-amiri text-ink text-right" style={{ writingDirection: "rtl", fontSize: arabicSize, lineHeight: arabicSize * 2 }}>{a.arabic}</Text>
              {showTranslation && <Text className="text-[#2F4F41] text-sm leading-5">{a.translation}</Text>}
              <View className="flex-row items-center -ml-2.5 mt-0.5">
                <Pressable onPress={() => (isPlaying ? toggle() : playSurah(surahNo, a.ayah))} accessibilityLabel="Play ayah" className="h-11 w-11 items-center justify-center">
                  <Ionicons name={isPlaying && playing ? "pause-circle-outline" : "play-circle-outline"} size={24} color="#0F7A49" />
                </Pressable>
                <Pressable onPress={() => toggleMark(a.ayah)} accessibilityLabel="Bookmark ayah" className="h-11 w-11 items-center justify-center">
                  <Ionicons name={marks.has(a.ayah) ? "bookmark" : "bookmark-outline"} size={22} color={marks.has(a.ayah) ? "#0F7A49" : "#4F6B5D"} />
                </Pressable>
                <Pressable
                  onPress={() => setShare(a)}
                  accessibilityLabel="Share ayah" className="h-11 w-11 items-center justify-center"
                >
                  <Ionicons name="share-social-outline" size={22} color="#4F6B5D" />
                </Pressable>
                <View className="flex-1" />
                <View className="rounded-xl bg-tint px-2.5 py-1"><Text className="text-brand text-xs font-semibold">{a.surah}:{a.ayah}</Text></View>
                <View className="w-2" />
              </View>
            </View>
          );
        }}
      />
      <ShareAyahModal
        visible={share != null}
        surahName={surah?.englishName ?? ""}
        surah={surahNo}
        ayah={share?.ayah ?? 0}
        arabic={share?.arabic ?? ""}
        translation={share?.translation ?? ""}
        onClose={() => setShare(null)}
      />
    </Screen>
  );
}
