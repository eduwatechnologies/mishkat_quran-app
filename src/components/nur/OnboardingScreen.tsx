import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { PillButton } from "./PillButton";
import { PrayerRing } from "./PrayerRing";
import { NUR } from "./theme";

// First onboarding page: light mint background, large white rounded card,
// a prayer-period illustration, heading + description and a green pill CTA.
export function OnboardingScreen({
  onNext,
  onSkip,
}: {
  onNext: () => void;
  onSkip: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const ring = Math.max(180, Math.min(width - 88, height * 0.36));

  return (
    <View style={{ flex: 1, backgroundColor: NUR.lightMint }}>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 4 }}>
          <View style={{ alignItems: "flex-end", paddingHorizontal: 8, paddingVertical: 6 }}>
            <Pressable accessibilityRole="button" hitSlop={12} onPress={onSkip}>
              <Text style={{ color: NUR.secondary, fontSize: 15, fontWeight: "700" }}>Skip</Text>
            </Pressable>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: NUR.white,
              borderRadius: 32,
              paddingHorizontal: 24,
              paddingTop: 24,
              paddingBottom: 28,
              marginTop: 4,
              shadowColor: NUR.dark,
              shadowOpacity: 0.08,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 12 },
              elevation: 4,
            }}
          >
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <PrayerRing width={ring} />
            </View>

            <Text
              style={{
                color: NUR.text,
                fontSize: Math.min(width * 0.07, 27),
                fontWeight: "800",
                textAlign: "center",
                marginTop: 8,
              }}
            >
              Never miss a prayer
            </Text>
            <Text
              style={{
                color: NUR.secondary,
                fontSize: 14.5,
                lineHeight: 22,
                textAlign: "center",
                marginTop: 10,
              }}
            >
              Accurate times for your city and madhhab, with a full Azan when it's time.
            </Text>

            <View style={{ marginTop: 22 }}>
              <PillButton label="Next" onPress={onNext} />
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
