import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { getCoords } from "@/services/location";
import {
  getById,
  isDbId,
  isFavourite,
  reportMosque,
  toggleFavourite,
  type Facilities,
  type Mosque,
  type MosqueTimes,
  type ReportType,
} from "@/services/mosques";
import { formatDistance, mapsDirUrl, travelMinutes } from "@/services/geo";

const TIMES: { key: keyof MosqueTimes; label: string }[] = [
  { key: "fajr", label: "Fajr" },
  { key: "dhuhr", label: "Dhuhr" },
  { key: "asr", label: "Asr" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isha", label: "Isha" },
  { key: "jumuah", label: "Jumu'ah" },
];

const FACILITIES: { key: keyof Facilities; label: string; icon: any }[] = [
  { key: "wudu", label: "Wudu area", icon: "water-outline" },
  { key: "womenSection", label: "Women's section", icon: "woman-outline" },
  { key: "parking", label: "Parking", icon: "car-outline" },
  { key: "toilets", label: "Toilets", icon: "man-outline" },
  { key: "accessible", label: "Wheelchair access", icon: "accessibility-outline" },
  { key: "janazah", label: "Janazah prayers", icon: "flower-outline" },
  { key: "classes", label: "Quran classes", icon: "book-outline" },
];

const STATUS: Record<Mosque["status"], { label: string; bg: string; text: string }> = {
  verified: { label: "Verified", bg: "bg-tint", text: "text-brand" },
  unverified: { label: "Unverified", bg: "bg-[#FDEBD3]", text: "text-[#8A4B0F]" },
  closed: { label: "Closed", bg: "bg-[#F7D9D8]", text: "text-[#B5504F]" },
};

const REPORTS: { type: ReportType; label: string }[] = [
  { type: "wrong_location", label: "Wrong location" },
  { type: "wrong_times", label: "Wrong times" },
  { type: "closed", label: "Closed or demolished" },
  { type: "duplicate", label: "Duplicate" },
  { type: "other", label: "Something else" },
];

export default function MosqueDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = decodeURIComponent(String(params.id ?? ""));
  const [mosque, setMosque] = useState<Mosque | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const loaded = useRef(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<ReportType>("wrong_location");
  const [reportNote, setReportNote] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const { lat, lng } = await getCoords();
      const m = await getById(id, { lat, lng });
      if (m) {
        setMosque(m);
        setError(null);
        loaded.current = true;
      } else if (!loaded.current) {
        setError("We couldn't find this mosque.");
      }
    } catch (e: any) {
      if (!loaded.current) setError(e?.message ?? "Couldn't load this mosque.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    setFav(mosque ? isFavourite(mosque.id) : false);
  }, [mosque]);

  const go = (mode: "driving" | "walking") => {
    if (!mosque) return;
    Linking.openURL(mapsDirUrl(mosque.latitude, mosque.longitude, mode)).catch(() => {});
  };

  const call = () => {
    if (mosque?.phone) Linking.openURL(`tel:${mosque.phone}`).catch(() => {});
  };

  const toggleFav = () => {
    if (!mosque) return;
    setFav(toggleFavourite(mosque));
  };

  const submitReport = async () => {
    if (!mosque) return;
    setReportBusy(true);
    try {
      await reportMosque(mosque, reportType, reportNote);
      setReportOpen(false);
      setReportNote("");
      Alert.alert("Thank you", "Your report has been sent for review.");
    } catch (e: any) {
      Alert.alert("Couldn't send report", e?.message ?? "Please try again.");
    } finally {
      setReportBusy(false);
    }
  };

  const times = mosque?.times;
  const hasTimes = times ? TIMES.some((t) => times[t.key]) : false;
  const facilities = mosque ? FACILITIES.filter((f) => mosque.facilities?.[f.key]) : [];
  const t = mosque && mosque.distanceM != null ? travelMinutes(mosque.distanceM) : null;
  const status = mosque ? STATUS[mosque.status] : null;

  return (
    <Screen bottom mini={false}>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-[17px] font-bold text-ink">Mosque</Text>
        <Pressable onPress={toggleFav} accessibilityLabel="Save mosque" className="h-11 w-11 items-center justify-center">
          <Ionicons name={fav ? "star" : "star-outline"} size={22} color={fav ? "#E3A008" : "#0B3B27"} />
        </Pressable>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0F7A49" />
          <Text className="mt-3 text-sm text-muted">Loading mosque…</Text>
        </View>
      ) : error || !mosque ? (
        <View className="flex-1 items-center justify-center px-10">
          <Text className="text-center text-muted">{error ?? "Mosque not found."}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center">
            <Text className="flex-1 text-2xl font-bold text-ink">{mosque.name}</Text>
            {status && (
              <View className={`ml-2 rounded-full px-3 py-1 ${status.bg}`}>
                <Text className={`text-xs font-semibold ${status.text}`}>{status.label}</Text>
              </View>
            )}
          </View>

          {mosque.address ? (
            <View className="mt-2 flex-row items-start">
              <Ionicons name="location-outline" size={16} color="#4F6B5D" style={{ marginTop: 2 }} />
              <Text className="ml-2 flex-1 text-sm text-muted">{mosque.address}</Text>
            </View>
          ) : null}
          {mosque.landmarkNote ? (
            <View className="mt-1.5 flex-row items-start">
              <Ionicons name="information-circle-outline" size={16} color="#4F6B5D" style={{ marginTop: 2 }} />
              <Text className="ml-2 flex-1 text-sm text-muted">{mosque.landmarkNote}</Text>
            </View>
          ) : null}
          {mosque.distanceM != null && (
            <Text className="mt-2 text-sm font-semibold text-brand">
              {formatDistance(mosque.distanceM)} away{t ? ` · ${t.walk} min walk · ${t.drive} min drive` : ""}
            </Text>
          )}

          <View className="mt-4 flex-row" style={{ gap: 12 }}>
            <Pressable onPress={() => go("driving")} className="flex-1 flex-row items-center justify-center rounded-2xl bg-ink py-3.5">
              <Ionicons name="navigate" size={18} color="#7BE3AC" />
              <Text className="ml-2 font-semibold text-white">Drive</Text>
            </Pressable>
            <Pressable onPress={() => go("walking")} className="flex-1 flex-row items-center justify-center rounded-2xl border border-line bg-white/80 py-3.5">
              <Ionicons name="walk" size={18} color="#0B3B27" />
              <Text className="ml-2 font-semibold text-ink">Walk</Text>
            </Pressable>
          </View>

          {mosque.phone ? (
            <Pressable onPress={call} className="mt-2 flex-row items-center justify-center rounded-2xl border border-line bg-white/80 py-3.5">
              <Ionicons name="call-outline" size={18} color="#0F7A49" />
              <Text className="ml-2 font-semibold text-ink">{mosque.phone}</Text>
            </Pressable>
          ) : null}

          <View className="mt-6 mb-2 flex-row items-center">
            <Text className="flex-1 text-sm font-bold text-ink">Prayer times</Text>
            {isDbId(mosque.id) && (
              <Pressable
                onPress={() => router.push(`/mosque/edit-times?id=${encodeURIComponent(mosque.id)}`)}
                className="flex-row items-center rounded-full border border-line bg-white/80 px-3 py-1.5"
              >
                <Ionicons name="create-outline" size={14} color="#0F7A49" />
                <Text className="ml-1 text-xs font-semibold text-ink">Edit times</Text>
              </Pressable>
            )}
          </View>
          <View className="overflow-hidden rounded-3xl border border-line bg-white">
            {hasTimes ? (
              <>
                {TIMES.map((row, i) => (
                  <View key={row.key} className={`flex-row items-center px-4 py-3 ${i > 0 ? "border-t border-line" : ""}`}>
                    <Text className="flex-1 text-sm font-semibold text-ink">{row.label}</Text>
                    <Text className="text-base font-bold text-ink">{times?.[row.key] || "--:--"}</Text>
                  </View>
                ))}
                {times?.updatedAt ? (
                  <View className="border-t border-line px-4 py-2.5">
                    <Text className="text-xs text-muted">Last updated {new Date(times.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</Text>
                  </View>
                ) : null}
              </>
            ) : (
              <View className="px-4 py-5">
                <Text className="text-sm text-muted">Iqamah times haven't been added for this mosque yet.</Text>
              </View>
            )}
          </View>

          <Text className="mt-6 mb-2 text-sm font-bold text-ink">Facilities</Text>
          {facilities.length ? (
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {facilities.map((f) => (
                <View key={f.key} className="flex-row items-center rounded-full border border-line bg-white/80 px-3.5 py-2">
                  <Ionicons name={f.icon} size={15} color="#0F7A49" />
                  <Text className="ml-1.5 text-xs font-semibold text-ink">{f.label}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View className="rounded-3xl border border-line bg-white/80 px-4 py-5">
              <Text className="text-sm text-muted">No facilities have been listed for this mosque yet.</Text>
            </View>
          )}

          <Pressable onPress={() => setReportOpen(true)} className="mt-6 flex-row items-center justify-center py-2">
            <Ionicons name="flag-outline" size={15} color="#4F6B5D" />
            <Text className="ml-1.5 text-xs font-semibold text-muted">Report a problem</Text>
          </Pressable>
        </ScrollView>
      )}

      <Modal visible={reportOpen} transparent animationType="slide" onRequestClose={() => setReportOpen(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setReportOpen(false)}>
          <Pressable className="rounded-t-3xl bg-white p-5" onPress={() => {}}>
            <Text className="text-lg font-bold text-ink">Report a problem</Text>
            <Text className="mt-1 text-xs text-muted">Tell us what's wrong and we'll review it.</Text>

            <View className="mt-4 flex-row flex-wrap" style={{ gap: 8 }}>
              {REPORTS.map((r) => (
                <Pressable
                  key={r.type}
                  onPress={() => setReportType(r.type)}
                  className={`rounded-full border px-3.5 py-2 ${reportType === r.type ? "border-ink bg-ink" : "border-line bg-white"}`}
                >
                  <Text className={`text-xs font-semibold ${reportType === r.type ? "text-white" : "text-ink"}`}>{r.label}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              value={reportNote}
              onChangeText={setReportNote}
              placeholder="Add a note (optional)"
              placeholderTextColor="#4F6B5D"
              multiline
              className="mt-4 min-h-[80px] rounded-2xl border border-line bg-white/80 px-3 py-3 text-ink"
              style={{ textAlignVertical: "top" }}
            />

            <Pressable
              onPress={submitReport}
              disabled={reportBusy}
              className={`mt-4 items-center rounded-2xl py-3.5 ${reportBusy ? "bg-ink/60" : "bg-ink"}`}
            >
              {reportBusy ? <ActivityIndicator color="#7BE3AC" /> : <Text className="font-semibold text-white">Send report</Text>}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
