import { useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, Text, View } from "react-native";
import ViewShot from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as MediaLibrary from "expo-media-library";
import QRCode from "react-native-qrcode-svg";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Mosque } from "./Mosque";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.quran.app";

type Props = {
  visible: boolean;
  onClose: () => void;
  headerRight?: string;
  heading?: string;
  arabic?: string;
  body?: string;
  badge?: string;
  maxBodyLines?: number;
  shareLabel?: string;
};

// A branded, social-media-ready image card used for ayahs and the daily devotion.
export function ShareCardModal({ visible, onClose, headerRight, heading, arabic = "", body = "", badge, maxBodyLines = 6, shareLabel = "Share" }: Props) {
  const shot = useRef<ViewShot>(null);
  const [busy, setBusy] = useState<"share" | "save" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const arabicSize = arabic.length > 300 ? 18 : arabic.length > 200 ? 22 : arabic.length > 120 ? 26 : 30;

  const capture = async (): Promise<string | null> => {
    const inst = shot.current;
    if (!inst || !inst.capture) return null;
    return inst.capture();
  };

  const onShare = async () => {
    setBusy("share");
    setNote(null);
    try {
      const uri = await capture();
      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: shareLabel });
      } else {
        setNote("Sharing isn't available on this device.");
      }
    } catch {
      setNote("Couldn't share right now. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const onSave = async () => {
    setBusy("save");
    setNote(null);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        setNote("Allow gallery access to save the card.");
        return;
      }
      const uri = await capture();
      if (uri) {
        await MediaLibrary.saveToLibraryAsync(uri);
        setNote("Saved to your gallery.");
      }
    } catch {
      setNote("Couldn't save right now. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <ViewShot ref={shot} options={{ format: "png", quality: 1 }} style={{ width: "100%" }}>
          <View className="w-full overflow-hidden rounded-[28px] bg-ink">
            <View pointerEvents="none" className="absolute -right-4 -top-3">
              <Mosque width={150} color="#7BE3AC" opacity={0.08} />
            </View>

            <View className="px-6 pb-6 pt-6">
              <View className="flex-row items-center">
                <Image source={require("../../assets/logo-badge.png")} style={{ width: 26, height: 26 }} />
                <Text className="ml-2 text-[12px] font-bold tracking-[2px] text-[#7BE3AC]">MISHKAT</Text>
                <View className="flex-1" />
                {!!headerRight && <Text className="text-[11px] font-medium text-[#BFE3CF]">{headerRight}</Text>}
              </View>

              <View className="my-5 h-px bg-[#1E5240]" />

              {!!heading && <Text className="text-[15px] font-bold text-[#E9FBF1]">{heading}</Text>}

              {!!arabic && (
                <Text className={`font-amiri text-right text-[#E9FBF1] ${heading ? "mt-3" : ""}`} style={{ writingDirection: "rtl", fontSize: arabicSize, lineHeight: arabicSize * 1.8 }}>
                  {arabic}
                </Text>
              )}

              {!!body && <Text numberOfLines={maxBodyLines} className={`${arabic || heading ? "mt-4" : ""} text-[13px] leading-5 text-[#BFE3CF]`}>{body}</Text>}

              {!!badge && (
                <View className="mt-5 flex-row items-center">
                  <View className="rounded-full bg-deep px-3 py-1.5">
                    <Text className="text-[11px] font-bold text-white">{badge}</Text>
                  </View>
                </View>
              )}

              <View className="my-5 h-px bg-[#1E5240]" />

              <View className="flex-row items-center">
                <View className="rounded-2xl bg-white p-2">
                  <QRCode value={PLAY_STORE_URL} size={68} color="#0B3B27" backgroundColor="#FFFFFF" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-[12px] font-bold text-[#E9FBF1]">Get Mishkat on Play Store</Text>
                  <Text className="mt-0.5 text-[11px] leading-4 text-[#7FB79C]">Scan to read, listen and reflect every day.</Text>
                </View>
              </View>
            </View>
          </View>
        </ViewShot>

        {!!note && <Text className="mt-3 text-center text-[12px] text-white/85">{note}</Text>}

        <View className="mt-5 flex-row items-center">
          <Pressable onPress={onClose} disabled={!!busy} accessibilityLabel="Close" className="h-12 w-12 items-center justify-center rounded-full bg-white/15">
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
          <Pressable onPress={onSave} disabled={!!busy} accessibilityLabel="Save to gallery" className="mx-3 h-12 flex-row items-center justify-center rounded-full bg-white/15 px-5">
            {busy === "save" ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="download-outline" size={18} color="#fff" />
                <Text className="ml-2 text-[13px] font-semibold text-white">Save</Text>
              </>
            )}
          </Pressable>
          <Pressable onPress={onShare} disabled={!!busy} accessibilityLabel={shareLabel} className="h-12 flex-row items-center justify-center rounded-full bg-brand px-6">
            {busy === "share" ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="share-social" size={18} color="#fff" />
                <Text className="ml-2 text-[13px] font-bold text-white">Share</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
