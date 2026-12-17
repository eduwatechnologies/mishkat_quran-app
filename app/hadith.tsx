import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { useCached } from "@/hooks/useCached";
import { dateKey } from "@/api/islamic";
import { getHadithOfDay } from "@/api/hadith";
import { HadithContent } from "@/components/HadithModal";

// Full-screen view of today's hadith — the target of the daily notification.
export default function HadithScreen() {
  const day = dateKey();
  const hadith = useCached(`hadith:${day}`, getHadithOfDay).data;
  return (
    <Screen>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">Hadith of the day</Text>
        <View className="w-11" />
      </View>
      <HadithContent hadith={hadith} />
    </Screen>
  );
}
