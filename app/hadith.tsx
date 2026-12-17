import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { useCached } from "@/hooks/useCached";
import { dateKey } from "@/api/islamic";
import { getHadithOfDay } from "@/api/hadith";
import { HadithContent } from "@/components/HadithModal";
import { ShareHadithModal } from "@/components/ShareHadithModal";

// Full-screen view of today's hadith — the target of the daily notification.
export default function HadithScreen() {
  const day = dateKey();
  const hadith = useCached(`hadith:${day}`, getHadithOfDay).data;
  const [share, setShare] = useState(false);
  return (
    <Screen>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">Hadith of the day</Text>
        <Pressable onPress={() => setShare(true)} accessibilityLabel="Share hadith" className="h-11 w-11 items-center justify-center"><Ionicons name="share-social-outline" size={22} color="#0B3B27" /></Pressable>
      </View>
      <HadithContent hadith={hadith} />
      <ShareHadithModal hadith={hadith} visible={share} onClose={() => setShare(false)} />
    </Screen>
  );
}
