import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { getCoords } from "@/services/location";
import { getById, saveTimes, type MosqueTimes } from "@/services/mosques";

const FIELDS: { key: keyof MosqueTimes; label: string }[] = [
  { key: "fajr", label: "Fajr" },
  { key: "dhuhr", label: "Dhuhr" },
  { key: "asr", label: "Asr" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isha", label: "Isha" },
  { key: "jumuah", label: "Jumu'ah" },
];

const TIME = /^\d{1,2}:\d{2}$/;

export default function EditTimes() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = decodeURIComponent(String(params.id ?? ""));

  const [name, setName] = useState("");
  const [times, setTimes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const { lat, lng } = await getCoords();
        const m = await getById(id, { lat, lng });
        if (m) {
          setName(m.name);
          setTimes({
            fajr: m.times?.fajr ?? "",
            dhuhr: m.times?.dhuhr ?? "",
            asr: m.times?.asr ?? "",
            maghrib: m.times?.maghrib ?? "",
            isha: m.times?.isha ?? "",
            jumuah: m.times?.jumuah ?? "",
          });
        }
      } catch (e: any) {
        setError(e?.message ?? "Couldn't load the current times.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const submit = async () => {
    for (const f of FIELDS) {
      const v = times[f.key]?.trim();
      if (v && !TIME.test(v)) return setError(`${f.label} should look like HH:MM (24-hour).`);
    }
    setSaving(true);
    setError(null);
    try {
      await saveTimes(id, {
        fajr: times.fajr?.trim() || null,
        dhuhr: times.dhuhr?.trim() || null,
        asr: times.asr?.trim() || null,
        maghrib: times.maghrib?.trim() || null,
        isha: times.isha?.trim() || null,
        jumuah: times.jumuah?.trim() || null,
      });
      router.back();
    } catch (e: any) {
      setError(e?.message ?? "Couldn't save the times. Please try again.");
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
        <Text className="flex-1 text-center text-[17px] font-bold text-ink">Edit times</Text>
        <View className="w-11" />
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0F7A49" />
        </View>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text className="text-base font-bold text-ink">{name || "Mosque"}</Text>
            <Text className="mt-1 text-xs text-muted">Enter iqamah times in 24-hour format, e.g. 05:30. Leave a field blank if unknown.</Text>

            {FIELDS.map((f) => (
              <View key={f.key} className="mt-4">
                <Text className="mb-1.5 text-sm font-bold text-ink">{f.label}</Text>
                <TextInput
                  value={times[f.key] ?? ""}
                  onChangeText={(v) => setTimes((t) => ({ ...t, [f.key]: v }))}
                  placeholder="HH:MM"
                  placeholderTextColor="#4F6B5D"
                  keyboardType="numbers-and-punctuation"
                  className="rounded-2xl border border-line bg-white/80 px-3 py-3 text-ink"
                />
              </View>
            ))}

            {error ? <Text className="mt-4 text-sm text-[#B5504F]">{error}</Text> : null}

            <Pressable
              onPress={submit}
              disabled={saving}
              className={`mt-6 flex-row items-center justify-center rounded-2xl py-4 ${saving ? "bg-ink/60" : "bg-ink"}`}
            >
              {saving ? <ActivityIndicator color="#7BE3AC" /> : <Text className="font-semibold text-white">Save times</Text>}
            </Pressable>
            <Text className="mt-2 text-center text-xs text-muted">Times you add are used by everyone who views this mosque.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}
