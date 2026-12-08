import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, View, ViewToken } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { ShareAyahModal } from "@/components/ShareAyahModal";
import { AyahWords, highlightIndex, splitWords } from "@/components/AyahWords";
import { AyahRow, SurahRow, db, setKv } from "@/db";
import { usePlayer } from "@/services/audio";
// [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
// import { isCombinedEdition } from "@/services/audio";
import { useSettings } from "@/store/settings";
import { recordPages } from "@/services/plan";
import { DownloadButton } from "@/components/DownloadButton";

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
const toArabicDigits = (n: number) => String(n).split("").map((d) => AR_DIGITS[Number(d)] ?? d).join("");

export default function Reader() {
  const { id, ayah } = useLocalSearchParams<{ id: string; ayah?: string }>();
  const surahNo = Number(id);
  const surah = db.getFirstSync<SurahRow>("SELECT * FROM surahs WHERE number = ?", [surahNo]);
  const [ayahs] = useState(() => db.getAllSync<AyahRow>("SELECT * FROM ayahs WHERE surah = ? ORDER BY ayah", [surahNo]));
  const [marks, setMarks] = useState<Set<number>>(
    () => new Set(db.getAllSync<{ ayah: number }>("SELECT ayah FROM bookmarks WHERE surah = ?", [surahNo]).map((b) => b.ayah))
  );
  const list = useRef<FlatList<AyahRow>>(null);
  const mushafRef = useRef<ScrollView>(null);
  const [mushafLines, setMushafLines] = useState<{ text: string; y: number; height: number }[]>([]);
  const [mushafView, setMushafView] = useState(0);
  const [cardY, setCardY] = useState(0);
  const [textY, setTextY] = useState(0);
  const [share, setShare] = useState<AyahRow | null>(null);

  const playing = usePlayer((s) => s.playing);
  const playSurah = usePlayer((s) => s.playSurah);
  const toggle = usePlayer((s) => s.toggle);
  // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
  // const toggleTranslationAudio = usePlayer((s) => s.toggleTranslationAudio);
  // const translationAudio = usePlayer((s) => isCombinedEdition(s.reciter));
  const playingAyah = usePlayer((s) => (s.surah === surahNo ? s.tracks[s.index]?.ayah ?? null : null));
  // Which word of the playing ayah is being recited (approx. from audio progress).
  const wordIdx = usePlayer((s) => {
    if (s.surah !== surahNo) return -1;
    const ay = s.tracks[s.index]?.ayah;
    if (ay == null) return -1;
    return highlightIndex(s.position, s.duration, splitWords(ayahs[ay - 1]?.arabic ?? "").length);
  });
  const { arabicSize, showTranslation, mushafMode, update } = useSettings();

  useEffect(() => {
    const idx = Number(ayah) - 1;
    if (idx > 0) setTimeout(() => list.current?.scrollToIndex({ index: idx, animated: false }), 100);
  }, [ayah]);

  // follow the recitation
  useEffect(() => {
    if (playingAyah) list.current?.scrollToIndex({ index: playingAyah - 1, animated: true, viewPosition: 0.2 });
  }, [playingAyah]);

  // follow the recitation in the mushaf (continuous) view
  useEffect(() => {
    if (!mushafMode || !playingAyah || !mushafView) return;
    const line = mushafLines.find((l) => l.text.includes(`﴿${toArabicDigits(playingAyah)}﴾`));
    if (!line) return;
    const y = Math.max(0, cardY + textY + line.y + line.height / 2 - mushafView / 2);
    mushafRef.current?.scrollTo({ y, animated: true });
  }, [mushafMode, playingAyah, mushafLines, mushafView, cardY, textY]);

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
        {/* [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
        <Pressable
          onPress={() => toggleTranslationAudio()}
          accessibilityLabel="Read translation after each ayah"
          accessibilityState={{ selected: translationAudio }}
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name={translationAudio ? "language" : "language-outline"} size={22} color={translationAudio ? "#0F7A49" : "#4F6B5D"} />
        </Pressable>
        */}
        <View className="w-11" />
        <View className="flex-1 items-center">
          <Text className="text-ink text-[17px] font-bold">{surah?.englishName}</Text>
          <Text className="text-muted text-xs">{surah?.ayahCount} Ayahs · Juz {ayahs[0]?.juz}</Text>
        </View>
        <Pressable
          onPress={() => update({ mushafMode: !mushafMode })}
          accessibilityLabel={mushafMode ? "Exit Quran view" : "Quran view"}
          accessibilityState={{ selected: mushafMode }}
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name={mushafMode ? "book" : "book-outline"} size={24} color={mushafMode ? "#0F7A49" : "#4F6B5D"} />
        </Pressable>
        <DownloadButton surah={surahNo} />
        <Pressable onPress={() => playSurah(surahNo, 1)} accessibilityLabel="Play surah" className="h-11 w-11 items-center justify-center">
          <Ionicons name="play-circle-outline" size={28} color="#0F7A49" />
        </Pressable>
      </View>

      {mushafMode ? (
        <ScrollView
          ref={mushafRef}
          onLayout={(e) => setMushafView(e.nativeEvent.layout.height)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="rounded-[24px] border border-line bg-[#FCFAF3] px-5 py-6" onLayout={(e) => setCardY(e.nativeEvent.layout.y)}>
            {hasBismillah && (
              <Text className="font-amiri text-ink text-center pb-5" style={{ fontSize: arabicSize, lineHeight: arabicSize * 2 }}>
                بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
              </Text>
            )}
            <Text
              className="font-amiri text-ink"
              style={{ fontSize: arabicSize, lineHeight: arabicSize * 2.2, writingDirection: "rtl", textAlign: "justify" }}
              onLayout={(e) => setTextY(e.nativeEvent.layout.y)}
              onTextLayout={(e) => {
                const lines = e.nativeEvent.lines.map((l) => ({ text: l.text, y: l.y, height: l.height }));
                setMushafLines((prev) => (prev.length === lines.length && prev[prev.length - 1]?.y === lines[lines.length - 1]?.y ? prev : lines));
              }}
            >
              {ayahs.map((a) => (
                <Text key={a.ayah}>
                  {a.ayah === playingAyah ? <AyahWords text={a.arabic} highlight={wordIdx} /> : a.arabic}{" "}
                  <Text className="text-brand">{`﴿${toArabicDigits(a.ayah)}﴾ `}</Text>
                </Text>
              ))}
            </Text>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          ref={list}
          data={ayahs}
          extraData={`${playingAyah}-${playing}-${wordIdx}`}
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
                <Text className="font-amiri text-ink text-right" style={{ writingDirection: "rtl", fontSize: arabicSize, lineHeight: arabicSize * 2 }}>
                  {isPlaying ? <AyahWords text={a.arabic} highlight={wordIdx} /> : a.arabic}
                </Text>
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
      )}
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
