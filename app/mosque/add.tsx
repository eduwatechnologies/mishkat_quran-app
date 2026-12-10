import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Camera, Map, type LngLat } from "@maplibre/maplibre-react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { getCoords } from "@/services/location";
import { addMosque, type Facilities } from "@/services/mosques";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

const FACILITIES: { key: keyof Facilities; label: string; icon: any }[] = [
  { key: "wudu", label: "Wudu area", icon: "water-outline" },
  { key: "womenSection", label: "Women's section", icon: "woman-outline" },
  { key: "parking", label: "Parking", icon: "car-outline" },
  { key: "toilets", label: "Toilets", icon: "man-outline" },
  { key: "accessible", label: "Wheelchair access", icon: "accessibility-outline" },
  { key: "janazah", label: "Janazah prayers", icon: "flower-outline" },
  { key: "classes", label: "Quran classes", icon: "book-outline" },
];

export default function AddMosque() {
  const [origin, setOrigin] = useState<LngLat | null>(null);
  const [camKey, setCamKey] = useState(0);
  const [point, setPoint] = useState<LngLat | null>(null);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [landmarkNote, setLandmarkNote] = useState("");
  const [phone, setPhone] = useState("");
  const [facilities, setFacilities] = useState<Facilities>({});

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { lat, lng } = await getCoords();
      setOrigin([lng, lat]);
      setPoint([lng, lat]);
    })();
  }, []);

  const recenter = () => {
    if (!origin) return;
    setPoint(origin);
    setCamKey((k) => k + 1); // remount the camera so it jumps back
  };

  const toggleFacility = (key: keyof Facilities) => setFacilities((f) => ({ ...f, [key]: !f[key] }));

  const submit = async () => {
    if (!name.trim()) return setError("Please enter the mosque name.");
    if (!point) return setError("Set the location on the map.");
    setSaving(true);
    setError(null);
    try {
      const m = await addMosque({
        name,
        latitude: point[1],
        longitude: point[0],
        address,
        landmarkNote,
        phone,
        facilities,
      });
      router.replace(`/mosque/${encodeURIComponent(m.id)}`);
    } catch (e: any) {
      setError(e?.message ?? "Couldn't add the mosque. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen bottom mini={false}>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-[17px] font-bold text-ink">Add a mosque</Text>
        <View className="w-11" />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text className="mb-2 text-sm font-bold text-ink">Location</Text>
          <View className="h-64 overflow-hidden rounded-3xl border border-line">
            {origin && (
              <Map style={{ flex: 1 }} mapStyle={MAP_STYLE} logo={false} onRegionDidChange={(e) => setPoint(e.nativeEvent.center)}>
                <Camera key={camKey} initialViewState={{ center: origin, zoom: 16 }} />
              </Map>
            )}
            <View pointerEvents="none" style={StyleSheet.absoluteFill} className="items-center justify-center">
              <Ionicons name="location" size={42} color="#B5504F" style={{ transform: [{ translateY: -20 }] }} />
            </View>
          </View>
          <View className="mt-2 flex-row items-center justify-between">
            <Text className="text-xs text-muted">Pan the map so the pin sits on the mosque.</Text>
            <Pressable onPress={recenter} className="flex-row items-center rounded-full border border-line bg-white/70 px-3 py-1.5">
              <Ionicons name="locate-outline" size={14} color="#0F7A49" />
              <Text className="ml-1 text-xs font-semibold text-ink">My location</Text>
            </Pressable>
          </View>

          <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Masjid An-Noor" />
          <Field label="Address (optional)" value={address} onChangeText={setAddress} placeholder="Street, area, city" />
          <Field label="How to find it (optional)" value={landmarkNote} onChangeText={setLandmarkNote} placeholder="e.g. opposite the market" />
          <Field label="Phone (optional)" value={phone} onChangeText={setPhone} placeholder="e.g. 0803 000 0000" keyboardType="phone-pad" />

          <Text className="mt-5 mb-2 text-sm font-bold text-ink">Facilities (optional)</Text>
          <View className="flex-row flex-wrap" style={{ gap: 8 }}>
            {FACILITIES.map((f) => {
              const on = !!facilities[f.key];
              return (
                <Pressable
                  key={f.key}
                  onPress={() => toggleFacility(f.key)}
                  className={`flex-row items-center rounded-full border px-3.5 py-2 ${on ? "border-ink bg-ink" : "border-line bg-white/80"}`}
                >
                  <Ionicons name={f.icon} size={15} color={on ? "#7BE3AC" : "#0F7A49"} />
                  <Text className={`ml-1.5 text-xs font-semibold ${on ? "text-white" : "text-ink"}`}>{f.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {error ? <Text className="mt-4 text-sm text-[#B5504F]">{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={saving}
            className={`mt-6 flex-row items-center justify-center rounded-2xl py-4 ${saving ? "bg-ink/60" : "bg-ink"}`}
          >
            {saving ? <ActivityIndicator color="#7BE3AC" /> : <Text className="font-semibold text-white">Add mosque</Text>}
          </Pressable>
          <Text className="mt-2 text-center text-xs text-muted">New mosques are marked unverified until confirmed.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "phone-pad";
}) {
  return (
    <View className="mt-4">
      <Text className="mb-1.5 text-sm font-bold text-ink">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#4F6B5D"
        keyboardType={keyboardType ?? "default"}
        className="rounded-2xl border border-line bg-white/80 px-3 py-3 text-ink"
      />
    </View>
  );
}
