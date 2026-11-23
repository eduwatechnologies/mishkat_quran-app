import { useState } from "react";
import { Pressable, Text, Vibration, View } from "react-native";
import { Screen } from "@/components/Screen";

const TARGETS = [33, 99, 100];

export default function Tasbih() {
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(33);

  const tap = () => {
    const n = count + 1;
    if (n >= target) { Vibration.vibrate([0, 60, 60, 60]); setCount(0); }
    else { Vibration.vibrate(10); setCount(n); }
  };

  return (
    <Screen>
      <Text className="text-ink text-[17px] font-bold text-center pt-3">Tasbih</Text>
      <View className="flex-row justify-center gap-2 mt-4">
        {TARGETS.map((t) => (
          <Pressable key={t} onPress={() => { setTarget(t); setCount(0); }} className={`rounded-full px-4 py-2.5 border ${t === target ? "bg-ink border-ink" : "bg-white/75 border-line"}`}>
            <Text className={`text-sm font-semibold ${t === target ? "text-white" : "text-ink"}`}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-1 items-center justify-center">
        <Pressable onPress={tap} accessibilityLabel="Count" className="h-64 w-64 rounded-full bg-deep items-center justify-center active:opacity-90">
          <Text className="text-white text-7xl font-bold">{count}</Text>
          <Text className="text-white text-sm mt-1">of {target}</Text>
        </Pressable>
        <Pressable onPress={() => setCount(0)} className="mt-8 px-6 py-3"><Text className="text-brand font-semibold">Reset</Text></Pressable>
      </View>
    </Screen>
  );
}
