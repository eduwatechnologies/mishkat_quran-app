import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { OnboardingScreen } from "./OnboardingScreen";
import { SplashScreen } from "./SplashScreen";

// Drives the first-launch intro: splash fades into the onboarding page, then
// `onDone` hands control back to the app (home tabs). Shown only once.
export function IntroFlow({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<"splash" | "onboarding">("splash");
  const fade = useRef(new Animated.Value(1)).current;
  const advanced = useRef(false);

  const toOnboarding = useCallback(() => {
    if (advanced.current) return;
    advanced.current = true;
    Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: true }).start(() => {
      setStep("onboarding");
      Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: true }).start();
    });
  }, [fade]);

  useEffect(() => {
    const t = setTimeout(toOnboarding, 2200);
    return () => clearTimeout(t);
  }, [toOnboarding]);

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={{ flex: 1, opacity: fade }}>
        {step === "splash" ? (
          <Pressable style={{ flex: 1 }} onPress={toOnboarding}>
            <SplashScreen />
          </Pressable>
        ) : (
          <OnboardingScreen onNext={onDone} onSkip={onDone} />
        )}
      </Animated.View>
    </View>
  );
}
