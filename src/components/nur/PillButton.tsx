import { useRef } from "react";
import { Animated, Pressable, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NUR } from "./theme";

// Large green pill CTA with a smooth press (scale) animation.
export function PillButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const to = (value: number) =>
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();

  return (
    <Animated.View
      style={{
        transform: [{ scale }],
        borderRadius: 999,
        shadowColor: NUR.dark,
        shadowOpacity: 0.28,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6,
      }}
    >
      <Pressable
        accessibilityRole="button"
        onPressIn={() => to(0.96)}
        onPressOut={() => to(1)}
        onPress={onPress}
      >
        <LinearGradient
          colors={["#3FEF9F", NUR.emerald]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 999, paddingVertical: 17, alignItems: "center" }}
        >
          <Text style={{ color: NUR.white, fontSize: 16, fontWeight: "800", letterSpacing: 0.3 }}>
            {label}
          </Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}
