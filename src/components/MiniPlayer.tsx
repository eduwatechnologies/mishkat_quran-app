import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { db } from "@/db";
import { usePlayer } from "@/services/audio";

export function MiniPlayer() {
  const { surah, tracks, index, playing, loading, position, duration, toggle, next, prev } = usePlayer();
  const name = useMemo(
    () => (surah == null ? "" : db.getFirstSync<{ englishName: string }>("SELECT englishName FROM surahs WHERE number = ?", [surah])?.englishName ?? ""),
    [surah]
  );
  if (surah == null) return null;
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  const hasPrev = index > 0;
  const hasNext = index < tracks.length - 1;

  return (
    <View className="mx-4 mb-2 flex-row items-center rounded-[20px] bg-ink py-2 pl-2.5 pr-2">
      <Pressable onPress={toggle} accessibilityLabel={playing ? "Pause" : "Play"} className="h-11 w-11 items-center justify-center rounded-full bg-deep">
        <Ionicons name={loading ? "hourglass-outline" : playing ? "pause" : "play"} size={20} color="#fff" />
      </Pressable>

      <Pressable onPress={() => router.push("/player")} className="mx-3 flex-1">
        <Text numberOfLines={1} className="text-[#E9FBF1] text-[13px] font-semibold">
          {name} · Ayah {tracks[index]?.ayah ?? ""}
        </Text>
        <View className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#3F6B56]">
          <View style={{ width: `${pct}%` }} className="h-1 rounded-full bg-[#7BE3AC]" />
        </View>
      </Pressable>

      <Pressable onPress={prev} disabled={!hasPrev} accessibilityLabel="Previous ayah" className="h-10 w-10 items-center justify-center">
        <Ionicons name="play-skip-back" size={19} color={hasPrev ? "#E9FBF1" : "#54755F"} />
      </Pressable>
      <Pressable onPress={next} disabled={!hasNext} accessibilityLabel="Next ayah" className="h-10 w-10 items-center justify-center">
        <Ionicons name="play-skip-forward" size={19} color={hasNext ? "#E9FBF1" : "#54755F"} />
      </Pressable>
    </View>
  );
}
