import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "@/components/Screen";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";
import {
  ADHKAR_IDS, Habit, HabitLog, QURAN_HABIT_ID,
  getHabit, getLog, iso, isDueToday, listHabits, progress, syncQuran, toggleHabit, todaySummary,
} from "@/services/habits";

const STATUS_LABEL: Record<string, string> = { done: "On time", late: "Late", missed: "Missed", grace: "Grace day", pending: "Pending" };
const STATUS_TONE: Record<string, string> = { done: "#0F7A49", late: "#B5811F", missed: "#B5504F", grace: "#0F7A49", pending: "#4F6B5D" };

function prayerChip(log: HabitLog | null) {
  const key = log?.status ?? "pending";
  return { label: STATUS_LABEL[key] ?? "Pending", tone: STATUS_TONE[key] ?? "#4F6B5D" };
}

function Check({ on }: { on: boolean }) {
  return (
    <View className={`h-9 w-9 items-center justify-center rounded-full ${on ? "bg-deep" : "bg-[#EEF3F0] border border-line"}`}>
      {on && <Ionicons name="checkmark" size={18} color="#fff" />}
    </View>
  );
}

export default function Habits() {
  const { timings, hijri } = usePrayerTimes();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tick, setTick] = useState(0);

  useFocusEffect(
    useCallback(() => {
      syncQuran();
      setHabits(listHabits().filter((h) => isDueToday(h)));
    }, [])
  );

  const date = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const date0 = iso();
  const reload = () => { syncQuran(); setHabits(listHabits().filter((h) => isDueToday(h))); setTick((t) => t + 1); };

  const sum = todaySummary();
  const prayers = habits.filter((h) => h.type === "prayer");
  const others = habits.filter((h) => h.type !== "prayer" && h.id !== QURAN_HABIT_ID);
  const quran = getHabit(QURAN_HABIT_ID);

  const onTogglePrayer = (h: Habit) => { toggleHabit(h, date0); reload(); };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <View className="flex-row items-center px-5 pt-3 pb-1">
          <View className="flex-1">
            <Text className="text-ink text-2xl font-bold">Habits</Text>
            <Text className="text-muted text-xs">{date}{hijri ? ` · ${hijri}` : ""}</Text>
          </View>
          <Pressable onPress={() => router.push("/habit/edit")} accessibilityLabel="New habit" className="h-11 w-11 items-center justify-center rounded-full bg-white/75">
            <Ionicons name="add" size={24} color="#0B3B27" />
          </Pressable>
        </View>

        <LinearGradient colors={["#6BE8A4", "#34D07F"]} style={{ marginHorizontal: 16, marginTop: 10, borderRadius: 28, padding: 20 }}>
          <Text className="text-[#08301F] text-[11px] font-bold tracking-wider">TODAY</Text>
          <View className="flex-row items-end mt-1">
            <Text className="text-[#08301F] text-5xl font-bold">{sum.prayersDone}<Text className="text-xl">/{sum.prayersTotal}</Text></Text>
            <Text className="text-[#08301F] text-sm font-semibold ml-2 mb-1">prayers logged</Text>
          </View>
          <View className="flex-row gap-2 mt-3">
            <View className="rounded-2xl bg-white/65 px-3.5 py-1.5">
              <Text className="text-[#08301F] text-[13px] font-semibold">🔥 Streak {sum.streak} day{sum.streak === 1 ? "" : "s"}</Text>
            </View>
            <View className="rounded-2xl bg-white/65 px-3.5 py-1.5">
              <Text className="text-[#08301F] text-[13px] font-semibold">{sum.pagesRead}/{sum.pagesGoal} pages</Text>
            </View>
          </View>
        </LinearGradient>

        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-6 mb-2">PRAYERS</Text>
        {prayers.map((h) => {
          const log = getLog(h.id, date0);
          const chip = prayerChip(log);
          const done = !!log && (log.status === "done" || log.status === "late" || log.status === "grace");
          return (
            <Pressable key={h.id} onPress={() => onTogglePrayer(h)} className="mx-4 mb-2 flex-row items-center rounded-[20px] border border-line bg-white/75 px-4 py-3">
              <View className="flex-1">
                <Text className="text-ink text-[15px] font-semibold">{h.name}</Text>
                <Text className="text-xs font-semibold" style={{ color: chip.tone }}>{chip.label}{timings?.[h.name] ? ` · ${timings[h.name]}` : ""}</Text>
              </View>
              <Check on={done} />
            </Pressable>
          );
        })}

        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-5 mb-2">READING</Text>
        {quran && (() => {
          const p = progress(quran);
          const pct = p.target > 0 ? Math.min(100, (p.value / p.target) * 100) : 0;
          return (
            <Pressable onPress={() => router.push(`/habit/${encodeURIComponent(quran.id)}`)} className="mx-4 mb-2 rounded-[20px] border border-line bg-white/75 px-4 py-3.5">
              <View className="flex-row items-center">
                <Text className="flex-1 text-ink text-[15px] font-semibold">{quran.name}</Text>
                <Text className="text-muted text-sm font-semibold">{p.value}/{p.target} pages</Text>
              </View>
              <View className="mt-2 h-1.5 rounded-full bg-[#DDEFE4]"><View style={{ width: `${pct}%` }} className="h-1.5 rounded-full bg-deep" /></View>
            </Pressable>
          );
        })()}

        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-5 mb-2">ADHKĀR</Text>
        {[ADHKAR_IDS.morning, ADHKAR_IDS.evening].map((id) => {
          const h = getHabit(id);
          if (!h) return null;
          const p = progress(h);
          return (
            <Pressable key={id} onPress={() => router.push(`/habit/${encodeURIComponent(id)}`)} className="mx-4 mb-2 flex-row items-center rounded-[20px] border border-line bg-white/75 px-4 py-3">
              <View className="flex-1">
                <Text className="text-ink text-[15px] font-semibold">{h.name}</Text>
                <Text className="text-muted text-xs">{p.value}/{p.target} done</Text>
              </View>
              <Check on={p.done} />
              <Ionicons name="chevron-forward" size={18} color="#4F6B5D" style={{ marginLeft: 8 }} />
            </Pressable>
          );
        })}

        {others.length > 0 && <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-5 mb-2">MY HABITS</Text>}
        {others.map((h) => {
          const p = progress(h);
          const label = h.inputType === "counter" ? `${p.value}/${p.target}` : undefined;
          return (
            <Pressable key={h.id} onPress={() => router.push(`/habit/${encodeURIComponent(h.id)}`)} className="mx-4 mb-2 flex-row items-center rounded-[20px] border border-line bg-white/75 px-4 py-3">
              <View className="flex-1">
                <Text className="text-ink text-[15px] font-semibold">{h.name}</Text>
                {label && <Text className="text-muted text-xs">{label}</Text>}
              </View>
              {h.inputType === "checkbox"
                ? <Pressable onPress={() => { toggleHabit(h, date0); reload(); }}><Check on={p.done} /></Pressable>
                : <Check on={p.done} />}
              <Pressable onPress={() => router.push(`/habit/${encodeURIComponent(h.id)}`)} className="pl-2"><Ionicons name="chevron-forward" size={18} color="#4F6B5D" /></Pressable>
            </Pressable>
          );
        })}

        {others.length === 0 && (
          <Pressable onPress={() => router.push("/habit/edit")} className="mx-4 mt-1 flex-row items-center rounded-[20px] border border-dashed border-line bg-white/60 px-4 py-3.5">
            <Ionicons name="add-circle-outline" size={22} color="#0F7A49" />
            <Text className="ml-3 text-ink text-sm font-semibold">Create a custom habit</Text>
          </Pressable>
        )}

        <Text className="text-muted text-xs text-center mt-6 px-10 leading-5">Tap a prayer to log it. Streaks are gentle — a missed day won’t undo everything.</Text>
      </ScrollView>
    </Screen>
  );
}
