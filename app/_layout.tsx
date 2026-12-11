import "../global.css";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "@expo-google-fonts/amiri/useFonts";
import { Amiri_400Regular } from "@expo-google-fonts/amiri/400Regular";
import { Amiri_700Bold } from "@expo-google-fonts/amiri/700Bold";
import { getKv, initDb, setKv } from "@/db";
import { syncQuran } from "@/services/syncQuran";
import { usePlayer } from "@/services/audio";
import { useSettings } from "@/store/settings";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { scheduleAll } from "@/services/notifications";
import { refreshWidget } from "@/services/widget";
import { startKahfWatch } from "@/services/kahf";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { IntroFlow } from "@/components/nur/IntroFlow";

type Phase = "loading" | "syncing" | "ready" | "error";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Amiri_400Regular, Amiri_700Bold });
  const [phase, setPhase] = useState<Phase>("loading");
  const [msg, setMsg] = useState("Preparing your Quran…");
  const [showIntro, setShowIntro] = useState(false);

  const boot = async () => {
    try {
      initDb();
      usePlayer.getState().init();
      useSettings.getState().load();
      const firstLaunch = !getKv("seenIntro");
      if (getKv("synced")) {
        setShowIntro(firstLaunch);
        return setPhase("ready");
      }
      setPhase("syncing");
      await syncQuran(setMsg);
      setShowIntro(firstLaunch);
      setPhase("ready");
    } catch (e: any) {
      setMsg(e?.message ?? "Something went wrong");
      setPhase("error");
    }
  };
  useEffect(() => { boot(); }, []);
  useEffect(() => { if (phase !== "ready") return;
    startKahfWatch();
    scheduleAll().catch(() => {});
    refreshWidget().catch(() => {});
    const open = (r: Notifications.NotificationResponse | null) => {
      const route = r?.notification.request.content.data?.route;
      if (typeof route === "string") router.push(route as any);
    };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [phase]);

  if (!fontsLoaded || phase !== "ready") {
    return (
      <View className="flex-1 items-center justify-center bg-mint px-8">
        <StatusBar style="dark" />
        {phase === "error" ? (
          <>
            <Text className="text-ink text-lg font-bold">Couldn't download the Quran</Text>
            <Text className="text-muted mt-2 text-center">{msg}. Check your internet and try again.</Text>
            <Pressable onPress={() => { setPhase("loading"); boot(); }} className="mt-6 rounded-2xl bg-ink px-6 py-3">
              <Text className="text-white font-semibold">Try again</Text>
            </Pressable>
          </>
        ) : (
          <>
            <ActivityIndicator color="#0F7A49" />
            <Text className="text-ink mt-4 font-semibold">{msg}</Text>
            <Text className="text-muted mt-1 text-xs">One-time setup, needs internet</Text>
          </>
        )}
      </View>
    );
  }
  if (showIntro) {
    return (
      <IntroFlow
        onDone={() => {
          setKv("seenIntro", "1");
          setShowIntro(false);
        }}
      />
    );
  }
  return (
    <View className="flex-1">
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="player" options={{ presentation: "modal" }} />
      </Stack>
      <UpdatePrompt />
    </View>
  );
}
