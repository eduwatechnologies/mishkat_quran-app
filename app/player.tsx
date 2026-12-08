import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { ShareAyahModal } from "@/components/ShareAyahModal";
import { AyahWords, highlightIndex, splitWords } from "@/components/AyahWords";
import { AyahRow, SurahRow, db } from "@/db";
import { usePlayer } from "@/services/audio";
// [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
// import { isCombinedEdition } from "@/services/audio";
import { useReciters } from "@/hooks/useReciters";
import { DownloadButton } from "@/components/DownloadButton";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Player() {
  const { surah, tracks, index, playing, loading, position, duration, repeat, reciter, error, toggle, next, prev, toggleRepeat, setReciter } = usePlayer();
  // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
  // const toggleTranslationAudio = usePlayer((s) => s.toggleTranslationAudio);
  // const translationAudio = usePlayer((s) => isCombinedEdition(s.reciter));
  const [picking, setPicking] = useState(false);
  const [share, setShare] = useState<AyahRow | null>(null);
  const reciters = useReciters();
  const ayahNo = tracks[index]?.ayah;

  const s = useMemo(() => (surah == null ? null : db.getFirstSync<SurahRow>("SELECT * FROM surahs WHERE number = ?", [surah])), [surah]);
  const a = useMemo(
    () => (surah == null || !ayahNo ? null : db.getFirstSync<AyahRow>("SELECT * FROM ayahs WHERE surah = ? AND ayah = ?", [surah, ayahNo])),
    [surah, ayahNo]
  );
  const reciterName = reciters.find((r) => r.identifier === reciter)?.englishName ?? "Reciter";
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  // Shrink the Arabic for long ayahs so they stay readable within the card.
  const len = a?.arabic?.length ?? 0;
  const arSize = len > 400 ? 21 : len > 280 ? 24 : len > 180 ? 27 : len > 110 ? 31 : 36;
  const wordIdx = highlightIndex(position, duration, splitWords(a?.arabic ?? "").length);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <Screen mini={false} bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={close} accessibilityLabel="Close" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-down" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-muted text-[13px]">Now playing</Text>
        <Pressable
          onPress={() => a && setShare(a)}
          disabled={!a}
          accessibilityLabel="Share ayah"
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name="share-social-outline" size={22} color={a ? "#0B3B27" : "#B8C9BF"} />
        </Pressable>
      </View>

      {surah == null ? (
        <View className="flex-1 items-center justify-center"><Text className="text-muted">Nothing playing yet</Text></View>
      ) : picking ? (
        <FlatList
          data={reciters}
          keyExtractor={(r) => r.identifier}
          ListEmptyComponent={<ActivityIndicator color="#0F7A49" style={{ marginTop: 40 }} />}
          renderItem={({ item: r }) => (
            <Pressable onPress={() => { setPicking(false); setReciter(r.identifier); }} className="flex-row items-center px-6 py-3.5">
              <Text className={`flex-1 text-base ${r.identifier === reciter ? "text-brand font-bold" : "text-ink"}`}>{r.englishName}</Text>
              {r.identifier === reciter && <Ionicons name="checkmark" size={20} color="#0F7A49" />}
            </Pressable>
          )}
        />
      ) : (
        <View className="flex-1 px-4 pt-2">
          <View className="flex-1 overflow-hidden rounded-3xl border border-line bg-white/75">
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingVertical: 24, paddingHorizontal: 20 }}
              showsVerticalScrollIndicator={false}
            >
              <Text className="text-brand text-[12px] font-semibold text-center">
                {s?.englishName} · Ayah {ayahNo} of {tracks.length}
              </Text>
              <Text
                className="font-amiri text-ink text-center mt-4"
                style={{ fontSize: arSize, lineHeight: arSize * 1.9, writingDirection: "rtl" }}
              >
                {a ? <AyahWords text={a.arabic} highlight={wordIdx} /> : null}
              </Text>
              <Text className="text-[#2F4F41] text-[15px] leading-6 text-center mt-4">{a?.translation}</Text>
              {error && <Text className="text-[#B5504F] text-center mt-3">{error}</Text>}
            </ScrollView>
            <LinearGradient
              pointerEvents="none"
              colors={["rgba(234,249,241,1)", "rgba(234,249,241,0)"]}
              style={{ position: "absolute", left: 0, right: 0, top: 0, height: 24 }}
            />
            <LinearGradient
              pointerEvents="none"
              colors={["rgba(246,253,249,0)", "rgba(246,253,249,1)"]}
              style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 24 }}
            />
          </View>
        </View>
      )}

      {surah != null && !picking && (
        <View className="px-7 pb-6">
          <View className="h-1 rounded-full bg-[#CFE7D9]"><View style={{ width: `${pct}%` }} className="h-1 rounded-full bg-deep" /></View>
          <View className="flex-row justify-between mt-2"><Text className="text-muted text-xs">{mmss(position)}</Text><Text className="text-muted text-xs">{mmss(duration)}</Text></View>

          <View className="flex-row items-center justify-center gap-5 py-5">
            <Pressable onPress={prev} accessibilityLabel="Previous ayah" className="h-12 w-12 items-center justify-center rounded-full bg-white/70 border border-line"><Ionicons name="play-skip-back" size={20} color="#0F7A49" /></Pressable>
            <Pressable onPress={toggle} accessibilityLabel={playing ? "Pause" : "Play"} className="h-[72px] w-[72px] items-center justify-center rounded-full bg-deep">
              {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name={playing ? "pause" : "play"} size={30} color="#fff" />}
            </Pressable>
            <Pressable onPress={next} accessibilityLabel="Next ayah" className="h-12 w-12 items-center justify-center rounded-full bg-white/70 border border-line"><Ionicons name="play-skip-forward" size={20} color="#0F7A49" /></Pressable>
          </View>

          <View className="flex-row flex-wrap justify-center gap-2">
            <Pressable onPress={() => setPicking(true)} className="rounded-full border border-line bg-white/70 px-4 py-3"><Text className="text-ink text-[13px] font-medium">{reciterName}</Text></Pressable>
            <Pressable onPress={toggleRepeat} className={`rounded-full border px-4 py-3 ${repeat ? "bg-ink border-ink" : "bg-white/70 border-line"}`}>
              <Text className={`text-[13px] font-medium ${repeat ? "text-white" : "text-ink"}`}>Repeat ayah</Text>
            </Pressable>
            {/* [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
            <Pressable onPress={toggleTranslationAudio} className={`rounded-full border px-4 py-3 ${translationAudio ? "bg-ink border-ink" : "bg-white/70 border-line"}`}>
              <Text className={`text-[13px] font-medium ${translationAudio ? "text-white" : "text-ink"}`}>Translation</Text>
            </Pressable>
            */}
          </View>
          {surah != null && <DownloadButton surah={surah} label />}
        </View>
      )}
      {picking && (
        <Pressable onPress={() => setPicking(false)} className="items-center py-4"><Text className="text-brand font-semibold">Cancel</Text></Pressable>
      )}
      <ShareAyahModal
        visible={share != null}
        surahName={s?.englishName ?? ""}
        surah={surah ?? 0}
        ayah={share?.ayah ?? 0}
        arabic={share?.arabic ?? ""}
        translation={share?.translation ?? ""}
        onClose={() => setShare(null)}
      />
    </Screen>
  );
}
