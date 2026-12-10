import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Pressable, Text, View } from "react-native";
import * as Updates from "expo-updates";
import Ionicons from "@expo/vector-icons/Ionicons";

export function UpdatePrompt() {
  const { isUpdateAvailable, isUpdatePending, isDownloading } = Updates.useUpdates();
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!Updates.isEnabled) return;
    Updates.checkForUpdateAsync().catch(() => {});
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") Updates.checkForUpdateAsync().catch(() => {});
    });
    return () => sub.remove();
  }, []);

  if (!Updates.isEnabled || dismissed) return null;
  if (!isUpdateAvailable && !isUpdatePending) return null;

  const ready = isUpdatePending;
  const working = busy || isDownloading;

  const apply = async () => {
    try {
      setBusy(true);
      if (!ready) await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch {
      setBusy(false);
    }
  };

  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-4 pb-6">
      <View className="flex-row items-center rounded-2xl bg-ink px-3.5 py-3" style={{ elevation: 8, shadowColor: "#0B3B27", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}>
        <Ionicons name={ready ? "sparkles" : "cloud-download-outline"} size={20} color="#D3F2E1" />
        <View className="ml-3 flex-1">
          <Text className="text-white text-[13px] font-bold">{ready ? "Update ready" : "Update available"}</Text>
          <Text className="text-tint text-[11px]">{ready ? "Restart to apply the latest version." : "Download the latest version."}</Text>
        </View>
        <Pressable onPress={apply} disabled={working} className="ml-2 h-9 items-center justify-center rounded-full bg-brand px-4">
          {working ? <ActivityIndicator color="#fff" size="small" /> : <Text className="text-white text-xs font-bold">{ready ? "Restart" : "Update"}</Text>}
        </Pressable>
        <Pressable onPress={() => setDismissed(true)} accessibilityLabel="Dismiss" className="ml-1 h-9 w-9 items-center justify-center">
          <Ionicons name="close" size={18} color="#7FB79C" />
        </Pressable>
      </View>
    </View>
  );
}
