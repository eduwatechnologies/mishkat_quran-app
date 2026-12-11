import { Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { Crescent } from "./Crescent";
import { SplashMosque } from "./SplashMosque";
import { NUR, SPLASH_GRADIENT, SPLASH_LOCATIONS } from "./theme";

// Full-screen branded splash: green gradient, crescent, app name + tagline,
// and a custom mosque skyline blending into the bottom.
export function SplashScreen() {
  const { width } = useWindowDimensions();
  const title = Math.min(width * 0.13, 54);

  return (
    <LinearGradient
      colors={SPLASH_GRADIENT}
      locations={SPLASH_LOCATIONS}
      style={{ flex: 1 }}
    >
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 32,
            paddingBottom: 40,
          }}
        >
          <Crescent size={title * 1.7} color={NUR.white} />
          <Text
            style={{
              color: NUR.dark,
              fontSize: title,
              fontWeight: "800",
              letterSpacing: 1,
              marginTop: 10,
            }}
          >
            Mishkat
          </Text>
          <Text
            style={{
              color: NUR.dark,
              fontSize: title * 0.62,
              fontFamily: "amiri-bold",
              marginTop: 2,
            }}
          >
            مشكاة
          </Text>
          <Text
            style={{
              color: "rgba(6,60,45,0.78)",
              fontSize: 14,
              fontWeight: "500",
              marginTop: 14,
              textAlign: "center",
            }}
          >
            A small step to Allah, every day.
          </Text>
        </View>

        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" }}>
          <SplashMosque width={width * 1.08} />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
