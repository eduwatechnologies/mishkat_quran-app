import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { TOTAL_PAGES, planStats, setPlan } from "@/services/plan";

const OPTIONS = [7, 15, 30, 60, 90, 180];

export default function Plan() {
  const [st, setSt] = useState(planStats());
  const choose = (days: number) => {
    const apply = () => { setPlan(days); setSt(planStats()); };
    if (days === st.plan.days) return;
    Alert.alert("Start a new plan?", `Finish the Quran in ${days} days. Your progress for the current plan will reset.`, [
      { text: "Cancel", style: "cancel" }, { text: "Start", onPress: apply },
    ]);
  };
  const reset = () =>
    Alert.alert("Restart this plan?", "Progress and the start date will reset.", [
      { text: "Cancel", style: "cancel" }, { text: "Restart", style: "destructive", onPress: () => { setPlan(st.plan.days); setSt(planStats()); } },
    ]);

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">Reading plan</Text>
        <View className="w-11" />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="mx-4 mt-3 rounded-3xl bg-deep p-5">
          <Text className="text-white text-xs font-medium">Today</Text>
          <Text className="text-white text-4xl font-bold">{st.today}<Text className="text-xl"> / {st.goal} pages</Text></Text>
          <Text className="text-white text-[13px] mt-1">Day {st.day} of {st.plan.days} · {st.total}/{TOTAL_PAGES} pages · streak {st.streak}</Text>
        </View>

        <Text className="text-ink text-[17px] font-bold px-5 mt-6 mb-2">Finish the Quran in</Text>
        <View className="mx-4 flex-row flex-wrap gap-2">
          {OPTIONS.map((d) => (
            <Pressable key={d} onPress={() => choose(d)} className={`rounded-2xl border px-4 py-3 ${d === st.plan.days ? "bg-ink border-ink" : "bg-white/75 border-line"}`}>
              <Text className={`text-[15px] font-bold ${d === st.plan.days ? "text-white" : "text-ink"}`}>{d} days</Text>
              <Text className={`text-xs ${d === st.plan.days ? "text-[#BFE3CF]" : "text-muted"}`}>{Math.ceil(TOTAL_PAGES / d)} pages/day</Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-muted text-xs px-5 mt-5 leading-5">
          A page counts as read when it appears on screen in the reader. The Quran has {TOTAL_PAGES} pages in the standard Madinah layout.
        </Text>

        <Pressable onPress={() => router.push("/settings")} className="mx-4 mt-5 flex-row items-center rounded-[18px] border border-line bg-white/75 px-4 py-3.5">
          <Ionicons name="notifications-outline" size={22} color="#0F7A49" />
          <Text className="flex-1 ml-3 text-ink text-sm font-semibold">Set a daily reminder</Text>
          <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
        </Pressable>
        <Pressable onPress={reset} className="items-center mt-6 py-3"><Text className="text-[#B5504F] font-semibold">Restart plan</Text></Pressable>
      </ScrollView>
    </Screen>
  );
}
