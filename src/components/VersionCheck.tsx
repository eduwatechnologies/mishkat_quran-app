import { useEffect, useState } from "react";
import { AppState, Linking, Pressable, Text, View } from "react-native";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { VERSION_URL } from "@/config";

const PLAY_WEB = `https://play.google.com/store/apps/details?id=${Constants.expoConfig?.android?.package ?? "com.sodiqabdulazeez.mishkatquran"}`;
const PLAY_MARKET = `market://details?id=${Constants.expoConfig?.android?.package ?? "com.sodiqabdulazeez.mishkatquran"}`;

// Compare dotted numeric versions. Returns true when a > b.
function isNewer(a: string, b: string): boolean {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

export function VersionCheck() {
  const current = Constants.expoConfig?.version ?? "0.0.0";
  const [outdated, setOutdated] = useState(false);
  const [required, setRequired] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${VERSION_URL}?t=${Date.now()}`);
        if (!res.ok) return;
        const data = (await res.json()) as { latest?: string; min?: string };
        if (data.latest && isNewer(data.latest, current)) setOutdated(true);
        if (data.min && isNewer(data.min, current)) setRequired(true);
      } catch {
        // Network failure — stay silent, never block the app.
      }
    };
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => sub.remove();
  }, [current]);

  if (!outdated || (dismissed && !required)) return null;

  const openStore = () => {
    Linking.openURL(PLAY_MARKET).catch(() => Linking.openURL(PLAY_WEB).catch(() => {}));
  };

  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-4 pb-6">
      <View className="flex-row items-center rounded-2xl bg-ink px-3.5 py-3" style={{ elevation: 8, shadowColor: "#0B3B27", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}>
        <Ionicons name="download-outline" size={20} color="#D3F2E1" />
        <View className="ml-3 flex-1">
          <Text className="text-white text-[13px] font-bold">{required ? "Update required" : "Update available"}</Text>
          <Text className="text-tint text-[11px]">{required ? "A newer version is needed to continue." : "A newer version is on the Play Store."}</Text>
        </View>
        <Pressable onPress={openStore} className="ml-2 h-9 items-center justify-center rounded-full bg-brand px-4">
          <Text className="text-white text-xs font-bold">Update</Text>
        </Pressable>
        {!required && (
          <Pressable onPress={() => setDismissed(true)} accessibilityLabel="Dismiss" className="ml-1 h-9 w-9 items-center justify-center">
            <Ionicons name="close" size={18} color="#7FB79C" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
