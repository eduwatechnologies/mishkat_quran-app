import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { PRAYERS, getHabit, getLog, isComplete, iso, prayerHabitId, todaySummary } from "@/services/habits";

// Compact "Today" summary card for the Home screen. Tapping opens the Habits tab.
export function HabitTodayCard() {
  const [sum, setSum] = useState(() => todaySummary());

  useFocusEffect(
    useCallback(() => {
      setSum(todaySummary());
    }, [])
  );

  const date = iso();
  const pct = sum.pagesGoal > 0 ? Math.min(100, (sum.pagesRead / sum.pagesGoal) * 100) : 0;

  return (
    <Pressable onPress={() => router.push("/(tabs)/habits")} className="mx-4 mt-3 rounded-3xl border border-line bg-white/75 p-4">
      <View className="flex-row items-center">
        <Text className="flex-1 text-ink text-[15px] font-bold">Today's habits</Text>
        <View className="flex-row items-center rounded-full bg-tint px-3 py-1">
          <Text className="text-brand text-[12px] font-bold">🔥 {sum.streak} day{sum.streak === 1 ? "" : "s"}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#4F6B5D" style={{ marginLeft: 6 }} />
      </View>

      <View className="flex-row items-center justify-between mt-3.5">
        {PRAYERS.map((p) => {
          const h = getHabit(prayerHabitId(p));
          const on = !!h && isComplete(h, getLog(h.id, date));
          return (
            <View key={p} className="items-center">
              <View className={`h-8 w-8 items-center justify-center rounded-full ${on ? "bg-deep" : "bg-[#EEF3F0] border border-line"}`}>
                {on ? <Ionicons name="checkmark" size={16} color="#fff" /> : <Text className="text-muted text-[11px] font-semibold">{p[0]}</Text>}
              </View>
              <Text className="text-muted text-[10px] mt-1">{p}</Text>
            </View>
          );
        })}
      </View>

      <View className="mt-4">
        <View className="flex-row items-center justify-between mb-1.5">
          <Text className="text-muted text-xs font-medium">Quran reading</Text>
          <Text className="text-ink text-xs font-bold">{sum.pagesRead}/{sum.pagesGoal} pages</Text>
        </View>
        <View className="h-1.5 rounded-full bg-[#DDEFE4]">
          <View style={{ width: `${pct}%` }} className="h-1.5 rounded-full bg-deep" />
        </View>
      </View>
    </Pressable>
  );
}
