import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { useCached } from "@/hooks/useCached";
import { getNames } from "@/api/islamic";

export default function Names() {
  const { data, error } = useCached("names", getNames);
  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text className="text-ink text-[17px] font-bold">99 Names of Allah</Text>
          <Text className="text-muted text-xs font-amiri">الأسماء الحسنى</Text>
        </View>
        <View className="w-11" />
      </View>
      {!data && !error && <ActivityIndicator color="#0F7A49" style={{ marginTop: 40 }} />}
      {error && <Text className="text-[#B5504F] text-center mt-10 px-8">Couldn't load the names. Check your internet.</Text>}
      <FlatList
        data={data ?? []}
        keyExtractor={(n) => String(n.number)}
        contentContainerStyle={{ paddingVertical: 8 }}
        renderItem={({ item: n }) => (
          <View className="mx-4 mb-2 flex-row items-center rounded-[18px] border border-line bg-white/75 px-4 py-3">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-tint mr-3"><Text className="text-brand text-xs font-semibold">{n.number}</Text></View>
            <View className="flex-1">
              <Text className="text-ink text-base font-semibold">{n.transliteration}</Text>
              <Text className="text-muted text-[13px]">{n.meaning}</Text>
            </View>
            <Text className="font-amiri text-[28px] text-ink">{n.name}</Text>
          </View>
        )}
      />
    </Screen>
  );
}
