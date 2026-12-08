import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Svg, { Circle, Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "@/components/Screen";
import { PRAYERS, formatCountdown, usePrayerTimes } from "@/hooks/usePrayerTimes";
import { getHabit, getLog, isComplete, iso, prayerHabitId, toggleHabit } from "@/services/habits";

const ARABIC: Record<string, string> = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };

export default function Salah() {
  const { timings, hijri, next, remainingMs, fraction, statusOf, error } = usePrayerTimes();
  const { width } = useWindowDimensions();
  const [, force] = useState(0);
  const date0 = iso();

  useFocusEffect(useCallback(() => { force((v) => v + 1); }, []));

  const onLog = (name: string) => {
    const h = getHabit(prayerHabitId(name));
    if (h) { toggleHabit(h, date0); force((v) => v + 1); }
  };

  // Dial geometry scales with screen width so the arc is never clipped.
  const pad = 26;
  const cx = width / 2;
  const r = width / 2 - pad;
  const cy = r + 18;
  const ang = Math.PI * (1 - fraction);
  const dx = cx + r * Math.cos(ang);
  const dy = cy - r * Math.sin(ang);
  const date = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <Text className="text-ink text-[17px] font-bold text-center pt-3">Prayer Times</Text>

        <View style={{ height: cy + 34 }} className="mt-2">
          <Svg width={width} height={cy} style={{ position: "absolute", top: 0 }}>
            <Path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`} stroke="#B9E4CC" strokeWidth={2} strokeDasharray="4 5" fill="none" />
            <Path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${dx} ${dy}`} stroke="#17885A" strokeWidth={3} strokeLinecap="round" fill="none" />
            <Circle cx={dx} cy={dy} r={11} fill="#fff" stroke="#17885A" strokeWidth={5} />
          </Svg>

          <View style={{ position: "absolute", left: 0, right: 0, top: cy - r * 0.62, alignItems: "center" }}>
            <Text numberOfLines={1} className="text-ink text-5xl font-bold">{next?.name ?? "…"}</Text>
            <Text numberOfLines={1} className="text-brand text-sm font-semibold mt-1">
              {next ? `begins in ${formatCountdown(remainingMs)}` : error ?? "Loading…"}
            </Text>
          </View>

          {timings && (
            <>
              <Text className="absolute text-muted text-xs" style={{ top: cy + 10, left: pad }}>Sunrise {timings.Sunrise}</Text>
              <Text className="absolute text-muted text-xs" style={{ top: cy + 10, right: pad }}>Isha {timings.Isha}</Text>
            </>
          )}
        </View>

        <View className="self-center mt-1 mb-4 rounded-full border border-line bg-white/75 px-5 py-2.5">
          <Text className="text-ink text-sm font-semibold text-center">{date}</Text>
          {hijri && <Text className="text-muted text-xs text-center mt-0.5">{hijri}</Text>}
        </View>

        {PRAYERS.map((p) => {
          const st = timings ? statusOf(p) : "upcoming";
          const isNext = st === "next";
          const habit = getHabit(prayerHabitId(p));
          const logged = !!habit && isComplete(habit, getLog(habit.id, date0));
          const row = (
            <Pressable onPress={() => onLog(p)} className="h-18 flex-row items-center px-4 py-2">
              <View className="flex-1">
                <Text className={`text-base text-[#08301F] ${isNext ? "font-bold" : "font-semibold"}`}>{p}</Text>
                <Text className="font-amiri text-[15px] text-ink/80">{ARABIC[p]}</Text>
              </View>
              <Text className="mr-3 text-lg font-bold text-ink">{timings?.[p] ?? "--:--"}</Text>
              <View className={`h-[30px] w-[30px] items-center justify-center rounded-full ${logged ? "bg-deep" : isNext ? "bg-white/70" : "bg-[#EEF3F0]"}`}>
                {logged
                  ? <Ionicons name="checkmark" size={16} color="#fff" />
                  : <Ionicons name="ellipse-outline" size={16} color={isNext ? "#0B3B27" : "#4F6B5D"} />}
              </View>
            </Pressable>
          );
          return (
            <View key={p} className="mx-4 mb-2 overflow-hidden rounded-[18px]">
              {isNext ? (
                <LinearGradient colors={["#6BE8A4", "#34D07F"]}>{row}</LinearGradient>
              ) : (
                <View className="border border-line bg-white/75">{row}</View>
              )}
            </View>
          );
        })}

        <Text className="text-muted text-xs text-center mt-1 mb-2">Tap a prayer to log it in Habits.</Text>

        <Pressable onPress={() => router.push("/qibla")} className="mx-4 mt-1 flex-row items-center rounded-[18px] border border-line bg-white/75 px-4 py-3.5">
          <Ionicons name="compass-outline" size={24} color="#0F7A49" />
          <Text className="flex-1 ml-3 text-sm font-semibold text-ink">Qibla direction</Text>
          <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
