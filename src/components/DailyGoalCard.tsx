import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Svg, { Circle } from "react-native-svg";
import Ionicons from "@expo/vector-icons/Ionicons";
import { TOTAL_PAGES, planStats } from "@/services/plan";

const Chip = ({ t, on }: { t: string; on: boolean }) => (
  <View className={`flex-row items-center rounded-2xl px-3 py-1.5 ${on ? "bg-tint" : "bg-[#EEF3F0]"}`}>
    <View className={`h-1.5 w-1.5 rounded-full mr-1.5 ${on ? "bg-deep" : "bg-[#B8C9BF]"}`} />
    <Text className={`text-xs font-medium ${on ? "text-ink" : "text-muted"}`}>{t}</Text>
  </View>
);

export function DailyGoalCard() {
  const [st, setSt] = useState(planStats());
  useFocusEffect(useCallback(() => { setSt(planStats()); }, []));
  const met = st.today >= st.goal;
  const dash = Math.min(1, st.today / st.goal) * 138.2;

  return (
    <Pressable onPress={() => router.push("/plan")} className="mx-4 mt-3 rounded-3xl border border-line bg-white/75 p-4">
      <View className="flex-row items-center">
        <View className="h-[52px] w-[52px]">
          <Svg width={52} height={52} viewBox="0 0 52 52">
            <Circle cx={26} cy={26} r={22} fill="none" stroke="#DDEFE4" strokeWidth={5} />
            <Circle cx={26} cy={26} r={22} fill="none" stroke="#17885A" strokeWidth={5} strokeLinecap="round" strokeDasharray={`${dash} 138.2`} rotation={-90} origin="26, 26" />
          </Svg>
          <View className="absolute inset-0 items-center justify-center"><Text className="text-ink text-[13px] font-bold">{Math.min(st.today, st.goal)}/{st.goal}</Text></View>
        </View>
        <View className="flex-1 ml-3.5">
          <Text className="text-brand text-[11px] font-bold tracking-wide">DAILY GOAL</Text>
          <Text className="text-ink text-base font-bold">{st.finished ? "Quran completed, masha'Allah" : `Finish the Quran in ${st.plan.days} days`}</Text>
          <Text className="text-muted text-xs">Day {st.day} of {st.plan.days} · {st.total}/{TOTAL_PAGES} pages</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#4F6B5D" />
      </View>
      <View className="flex-row flex-wrap gap-2 mt-3.5">
        <Chip on={met} t={met ? "Today's goal done" : `${st.goal - st.today} pages left today`} />
        <Chip on={st.streak > 0} t={`Streak ${st.streak} day${st.streak === 1 ? "" : "s"}`} />
      </View>
    </Pressable>
  );
}
