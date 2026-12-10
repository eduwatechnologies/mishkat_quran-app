import { Alert, Pressable, Text } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePlayer } from "@/services/audio";
import { useDownloads } from "@/services/downloads";
import { isDownloaded } from "@/services/audioFiles";

export function DownloadButton({ surah, label = false }: { surah: number; label?: boolean }) {
  const reciter = usePlayer((s) => s.reciter);
  useDownloads((s) => s.version); // re-render when a download finishes
  const progress = useDownloads((s) => s.progress[`${reciter}:${surah}`]);
  const error = useDownloads((s) => s.error);
  const { start, remove } = useDownloads.getState();
  const done = isDownloaded(reciter, surah);
  const busy = progress !== undefined;
  const pct = Math.round((progress ?? 0) * 100);

  const press = () => {
    if (busy) return;
    if (done) Alert.alert("Remove download?", "The audio for this surah will be deleted from your phone.", [
      { text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: () => remove(surah) },
    ]);
    else start(surah);
  };

  const text = busy ? `Downloading ${pct}%` : done ? "Downloaded · tap to remove" : error ? "Retry download" : "Download surah for offline";
  return (
    <Pressable onPress={press} accessibilityLabel={text} className={label ? "min-h-[44px] flex-row items-center justify-center gap-2" : "h-11 w-11 items-center justify-center"}>
      {busy && !label ? <Text className="text-brand text-[11px] font-bold">{pct}%</Text>
        : <Ionicons name={done ? "checkmark-circle" : "cloud-download-outline"} size={label ? 18 : 24} color="#0F7A49" />}
      {label && <Text className="text-brand text-sm font-semibold">{text}</Text>}
    </Pressable>
  );
}
