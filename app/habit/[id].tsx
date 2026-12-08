import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "@/components/Screen";
import { ADHKAR_SETS, Dhikr } from "@/services/adhkar";
import {
  ADHKAR_IDS, Habit, QURAN_HABIT_ID, addManualPages, adjustCounter,
  deleteHabit, effectiveTarget, getHabit, getLog, graceDaysUsedThisMonth, habitStats,
  isComplete, iso, isDueToday, markStatus, setLog, syncQuran, toggleHabit, useGraceDay,
} from "@/services/habits";
import { useSettings } from "@/store/settings";
import { scheduleAll } from "@/services/notifications";

const STATUS_LABEL: Record<string, string> = { done: "On time", late: "Late", missed: "Missed", grace: "Grace day", pending: "Not done" };
const STATUS_TONE: Record<string, string> = { done: "#0F7A49", late: "#B5811F", missed: "#B5504F", grace: "#0F7A49", pending: "#4F6B5D" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["S", "M", "T", "W", "T", "F", "S"];

const back = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/habits"));

function statusFor(habit: Habit, date: string): "none" | "future" | "done" | "late" | "missed" | "grace" | "pending" {
  const d = new Date(`${date}T12:00:00`);
  if (!isDueToday(habit, d)) return "none";
  const log = getLog(habit.id, date);
  if (log && isComplete(habit, log)) return (log.status === "pending" ? "done" : log.status);
  if (date > iso()) return "future";
  return date < iso() ? "missed" : "pending";
}

const cellTone: Record<string, { bg: string; fg: string }> = {
  done: { bg: "#17885A", fg: "#fff" },
  late: { bg: "#F0C878", fg: "#6B4E0F" },
  grace: { bg: "#BDEBD0", fg: "#0F7A49" },
  missed: { bg: "#F1CBC9", fg: "#9C3B39" },
  pending: { bg: "#E3EFE8", fg: "#4F6B5D" },
  none: { bg: "transparent", fg: "#B7CCC1" },
  future: { bg: "transparent", fg: "#8AA095" },
};

export default function HabitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const habitId = decodeURIComponent(id ?? "");
  const [, setVersion] = useState(0);
  const [ym, setYm] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const graceDays = useSettings((s) => s.habitGraceDays);

  const habit = getHabit(habitId);
  const bump = () => setVersion((v) => v + 1);

  useFocusEffect(
    useCallback(() => {
      if (habit?.id === QURAN_HABIT_ID) { syncQuran(); bump(); }
    }, [habit?.id])
  );

  if (!habit) {
    return (
      <Screen bottom>
        <View className="flex-row items-center px-3 pt-1">
          <Pressable onPress={back} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
          <Text className="flex-1 text-center text-ink text-[17px] font-bold">Habit</Text>
          <View className="w-11" />
        </View>
        <Text className="text-muted text-center mt-20">This habit no longer exists.</Text>
      </Screen>
    );
  }

  const date = iso();
  const log = getLog(habit.id, date);
  const target = effectiveTarget(habit);
  const stats = habitStats(habit);
  const done = isComplete(habit, log);

  const set = habit.id === ADHKAR_IDS.morning ? ADHKAR_SETS.morning : habit.id === ADHKAR_IDS.evening ? ADHKAR_SETS.evening : null;

  // ---- mutations ----
  const onToggle = () => { toggleHabit(habit, date); bump(); };
  const onLate = () => { markStatus(habit.id, date, done && log?.status === "late" ? "pending" : "late"); bump(); };
  const onCounter = (delta: number) => {
    if (habit.id === QURAN_HABIT_ID) addManualPages(delta);
    else adjustCounter(habit, date, delta);
    bump();
  };
  const onDhikr = (d: Dhikr) => {
    const counts = (log?.meta?.counts as Record<string, number>) ?? {};
    const cur = counts[d.id] ?? 0;
    const nextVal = cur >= d.count ? 0 : cur + 1;
    const next = { ...counts, [d.id]: nextVal };
    const completed = (set ?? []).filter((x) => (next[x.id] ?? 0) >= x.count).length;
    setLog(habit.id, date, { value: completed, meta: { counts: next } });
    bump();
  };
  const resetDhikr = () => { setLog(habit.id, date, { value: 0, meta: { counts: {} } }); bump(); };

  const useGrace = () => {
    if (graceDaysUsedThisMonth() >= graceDays) {
      Alert.alert("No grace days left", `You've used all ${graceDays} grace day${graceDays === 1 ? "" : "s"} this month.`);
      return;
    }
    // Apply to the most recent due-but-unfinished day (yesterday backwards).
    let picked: string | null = null;
    for (let i = 1; i <= 30; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      if (!isDueToday(habit, d)) continue;
      const s = statusFor(habit, iso(d));
      if (s === "missed") { picked = iso(d); break; }
    }
    if (!picked) { Alert.alert("Nothing to excuse", "There's no recent missed day to cover."); return; }
    useGraceDay(habit, picked);
    bump();
  };

  const onDelete = () =>
    Alert.alert("Delete this habit?", "Its history will be removed from this device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { deleteHabit(habit.id); scheduleAll().catch(() => {}); back(); } },
    ]);

  // ---- calendar ----
  const firstDow = new Date(ym.y, ym.m, 1).getDay();
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const shift = (d: number) => setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
  const cellDate = (n: number) => `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={back} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold" numberOfLines={1}>{habit.name}</Text>
        {habit.type === "custom" ? (
          <Pressable onPress={() => router.push(`/habit/edit?id=${encodeURIComponent(habit.id)}`)} accessibilityLabel="Edit habit" className="h-11 w-11 items-center justify-center">
            <Ionicons name="create-outline" size={22} color="#0B3B27" />
          </Pressable>
        ) : <View className="w-11" />}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <LinearGradient colors={["#6BE8A4", "#34D07F"]} style={{ marginHorizontal: 16, marginTop: 8, borderRadius: 28, padding: 20 }}>
          <Text className="text-[#08301F] text-[11px] font-bold tracking-wider">CURRENT STREAK</Text>
          <View className="flex-row items-end mt-1">
            <Text className="text-[#08301F] text-5xl font-bold">{stats.streak}</Text>
            <Text className="text-[#08301F] text-sm font-semibold ml-2 mb-1.5">day{stats.streak === 1 ? "" : "s"}</Text>
          </View>
          <View className="flex-row gap-2 mt-3">
            <View className="rounded-2xl bg-white/65 px-3.5 py-1.5"><Text className="text-[#08301F] text-[13px] font-semibold">Best {stats.best}</Text></View>
            {habit.type === "quran" && <View className="rounded-2xl bg-white/65 px-3.5 py-1.5"><Text className="text-[#08301F] text-[13px] font-semibold">{log?.value ?? 0}/{target} pages</Text></View>}
            {set && <View className="rounded-2xl bg-white/65 px-3.5 py-1.5"><Text className="text-[#08301F] text-[13px] font-semibold">{log?.value ?? 0}/{target} dhikr</Text></View>}
          </View>
        </LinearGradient>

        {/* ---- today ---- */}
        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-6 mb-2">TODAY</Text>

        {set ? (
          <View className="mx-4 rounded-[20px] border border-line bg-white/75 px-3 py-2">
            <View className="flex-row items-center px-1 pt-1 pb-2">
              <Text className="flex-1 text-muted text-xs">{log?.value ?? 0} of {target} complete</Text>
              <Pressable onPress={resetDhikr}><Text className="text-brand text-xs font-semibold">Reset</Text></Pressable>
            </View>
            {set.map((d) => {
              const counts = (log?.meta?.counts as Record<string, number>) ?? {};
              const n = counts[d.id] ?? 0;
              const full = n >= d.count;
              return (
                <Pressable key={d.id} onPress={() => onDhikr(d)} className="border-t border-line/60 py-3">
                  <View className="flex-row items-center">
                    <View className="flex-1 pr-2">
                      <Text className="font-amiri text-[17px] text-ink leading-8" numberOfLines={3}>{d.arabic}</Text>
                      <Text className="text-muted text-[12px] mt-1" numberOfLines={3}>{d.translation}</Text>
                      <Text className="text-muted text-[11px] mt-0.5 italic">{d.ref}</Text>
                    </View>
                    <View className={`h-11 min-w-[52px] items-center justify-center rounded-full px-2 ${full ? "bg-deep" : "bg-[#EEF3F0] border border-line"}`}>
                      {full ? <Ionicons name="checkmark" size={20} color="#fff" /> : <Text className="text-ink text-[13px] font-bold">{n}/{d.count}</Text>}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : habit.inputType === "counter" ? (
          <View className="mx-4 rounded-[20px] border border-line bg-white/75 p-4">
            <View className="flex-row items-center justify-between">
              <Pressable onPress={() => onCounter(-1)} accessibilityLabel="Decrease" className="h-12 w-12 items-center justify-center rounded-full bg-[#EEF3F0] border border-line">
                <Ionicons name="remove" size={24} color="#0B3B27" />
              </Pressable>
              <View className="items-center">
                <Text className="text-ink text-3xl font-bold">{log?.value ?? 0}<Text className="text-muted text-lg"> / {target}</Text></Text>
                <Text className="text-[13px] font-semibold" style={{ color: STATUS_TONE[log?.status ?? "pending"] }}>{STATUS_LABEL[log?.status ?? "pending"]}</Text>
              </View>
              <Pressable onPress={() => onCounter(1)} accessibilityLabel="Increase" className="h-12 w-12 items-center justify-center rounded-full bg-ink">
                <Ionicons name="add" size={24} color="#fff" />
              </Pressable>
            </View>
            <View className="mt-4 h-1.5 rounded-full bg-[#DDEFE4]"><View style={{ width: `${target > 0 ? Math.min(100, ((log?.value ?? 0) / target) * 100) : 0}%` }} className="h-1.5 rounded-full bg-deep" /></View>
            {habit.type === "quran" && <Text className="text-muted text-xs mt-3 leading-5">Pages you read in the app count automatically. Use + to add pages read elsewhere.</Text>}
          </View>
        ) : (
          <View className="mx-4 rounded-[20px] border border-line bg-white/75 p-4">
            <Pressable onPress={onToggle} className={`flex-row items-center justify-center rounded-2xl py-3.5 ${done ? "bg-deep" : "bg-ink"}`}>
              <Ionicons name={done ? "checkmark-circle" : "ellipse-outline"} size={22} color="#fff" />
              <Text className="text-white font-bold text-[15px] ml-2">{done ? "Completed" : "Mark as done"}</Text>
            </Pressable>
            {isDueToday(habit) && (
              <Pressable onPress={onLate} className="mt-2 flex-row items-center justify-center rounded-2xl border border-line bg-white py-3">
                <Ionicons name="time-outline" size={18} color="#B5811F" />
                <Text className="text-[#B5811F] font-semibold text-[14px] ml-2">{log?.status === "late" ? "Undo late" : "Mark as late"}</Text>
              </Pressable>
            )}
            <Text className="text-muted text-xs mt-3 text-center">Status: <Text style={{ color: STATUS_TONE[log?.status ?? "pending"] }} className="font-semibold">{STATUS_LABEL[log?.status ?? "pending"]}</Text></Text>
          </View>
        )}

        {/* ---- grace day ---- */}
        <Pressable onPress={useGrace} className="mx-4 mt-3 flex-row items-center rounded-[18px] border border-line bg-white/75 px-4 py-3.5">
          <Ionicons name="leaf-outline" size={22} color="#0F7A49" />
          <View className="flex-1 ml-3">
            <Text className="text-ink text-sm font-semibold">Use a grace day</Text>
            <Text className="text-muted text-xs">{Math.max(0, graceDays - graceDaysUsedThisMonth())} of {graceDays} left this month</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
        </Pressable>

        {/* ---- calendar ---- */}
        <View className="flex-row items-center px-5 mt-6 mb-2">
          <Text className="flex-1 text-ink text-[15px] font-bold">{MONTHS[ym.m]} {ym.y}</Text>
          <Pressable onPress={() => shift(-1)} accessibilityLabel="Previous month" className="h-8 w-8 items-center justify-center"><Ionicons name="chevron-back" size={20} color="#0B3B27" /></Pressable>
          <Pressable onPress={() => shift(1)} accessibilityLabel="Next month" className="h-8 w-8 items-center justify-center"><Ionicons name="chevron-forward" size={20} color="#0B3B27" /></Pressable>
        </View>
        <View className="mx-4 rounded-[20px] border border-line bg-white/75 p-3">
          <View className="flex-row">{DOW.map((d, i) => <Text key={i} className="flex-1 text-center text-muted text-[11px] font-semibold py-1">{d}</Text>)}</View>
          <View className="flex-row flex-wrap">
            {cells.map((n, i) => {
              if (n === null) return <View key={i} style={{ width: `${100 / 7}%` }} className="aspect-square p-0.5" />;
              const ds = cellDate(n);
              const st = statusFor(habit, ds);
              const tone = cellTone[st];
              const isToday = ds === iso();
              return (
                <View key={i} style={{ width: `${100 / 7}%` }} className="aspect-square p-0.5">
                  <View className={`flex-1 items-center justify-center rounded-xl ${isToday ? "border-2 border-ink" : ""}`} style={{ backgroundColor: tone.bg }}>
                    <Text className="text-[12px] font-semibold" style={{ color: tone.fg }}>{n}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View className="flex-row flex-wrap justify-center gap-3 mt-4 px-4">
          {(["done", "late", "grace", "missed"] as const).map((k) => (
            <View key={k} className="flex-row items-center">
              <View className="h-3 w-3 rounded-sm mr-1.5" style={{ backgroundColor: cellTone[k].bg }} />
              <Text className="text-muted text-[11px]">{STATUS_LABEL[k] === "On time" ? "Done" : STATUS_LABEL[k]}</Text>
            </View>
          ))}
        </View>

        {habit.type === "custom" && (
          <Pressable onPress={onDelete} className="items-center mt-8 py-3"><Text className="text-[#B5504F] font-semibold">Delete habit</Text></Pressable>
        )}
      </ScrollView>
    </Screen>
  );
}
