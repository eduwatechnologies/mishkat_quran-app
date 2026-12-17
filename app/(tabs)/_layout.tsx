import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

const icon = (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: string; size: number }) => <Ionicons name={name} size={size} color={color} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0F7A49",
        tabBarInactiveTintColor: "#4F6B5D",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: { backgroundColor: "rgba(255,255,255,0.92)", borderTopColor: "#D3EBDD" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("home-outline") }} />
      <Tabs.Screen name="quran" options={{ title: "Quran", tabBarIcon: icon("book-outline") }} />
      <Tabs.Screen name="salah" options={{ title: "Salah", tabBarIcon: icon("time-outline") }} />
      <Tabs.Screen name="tasbih" options={{ title: "Tasbih", tabBarIcon: icon("radio-button-on-outline") }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: icon("settings-outline") }} />
    </Tabs>
  );
}
