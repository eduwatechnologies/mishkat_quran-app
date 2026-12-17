import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Hadith, NAWAWI_COUNT, NAWAWI_NAME } from "@/api/hadith";

// The full hadith, shared by the home popup and the /hadith deep-link screen.
export function HadithContent({ hadith }: { hadith: Hadith | null }) {
  if (!hadith) {
    return <Text className="text-muted text-sm p-6 text-center">Loading today's hadith…</Text>;
  }
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      <Text className="text-brand text-[11px] font-bold tracking-wide">
        HADITH OF THE DAY · {hadith.number}/{NAWAWI_COUNT}
      </Text>
      <Text className="text-ink text-base font-bold mt-0.5">{NAWAWI_NAME}</Text>
      {!!hadith.arabic && (
        <Text className="font-amiri text-[22px] leading-[44px] text-right text-ink mt-4">{hadith.arabic}</Text>
      )}
      <Text className="text-muted text-[15px] leading-6 mt-4">{hadith.english}</Text>
    </ScrollView>
  );
}

export function HadithModal({ hadith, visible, onClose, onShare }: { hadith: Hadith | null; visible: boolean; onClose: () => void; onShare?: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Close" />
        <View className="h-[80%] rounded-t-[28px] bg-white">
          <View className="flex-row items-center justify-between px-5 pt-4">
            <Text className="text-ink text-[17px] font-bold">Hadith of the day</Text>
            <View className="flex-row items-center">
              {!!onShare && (
                <Pressable onPress={onShare} accessibilityLabel="Share hadith" className="mr-2 h-9 w-9 items-center justify-center rounded-full bg-tint">
                  <Ionicons name="share-social-outline" size={18} color="#0B3B27" />
                </Pressable>
              )}
              <Pressable onPress={onClose} accessibilityLabel="Close" className="h-9 w-9 items-center justify-center rounded-full bg-tint">
                <Ionicons name="close" size={20} color="#0B3B27" />
              </Pressable>
            </View>
          </View>
          <HadithContent hadith={hadith} />
        </View>
      </View>
    </Modal>
  );
}
