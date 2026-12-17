import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Linking, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Camera, Map, Marker, type LngLat } from "@maplibre/maplibre-react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { getCoords } from "@/services/location";
import { cacheNearby, getCachedNearby, getNearby, searchByName, type Mosque } from "@/services/mosques";
import { formatDistance, mapsDirUrl, travelMinutes, type Coords } from "@/services/geo";

// Free, key-less vector style (OpenStreetMap data), so there are no map costs.
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

function MosqueCard({ m, onOpen, onDir }: { m: Mosque; onOpen: () => void; onDir: () => void }) {
  const t = m.distanceM != null ? travelMinutes(m.distanceM) : null;
  return (
    <Pressable onPress={onOpen} className="rounded-3xl border border-line bg-white p-4">
      <View className="flex-row items-start">
        <View className="flex-1 pr-1">
          <View className="flex-row items-center">
            <Text numberOfLines={1} className="shrink text-base font-bold text-ink">{m.name}</Text>
            {m.status === "verified" && <Ionicons name="checkmark-circle" size={15} color="#0F7A49" style={{ marginLeft: 4 }} />}
          </View>
          {m.address ? <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">{m.address}</Text> : null}
          <View className="mt-1.5 flex-row items-center">
            {m.distanceM != null && <Text className="text-xs font-semibold text-brand">{formatDistance(m.distanceM)} away</Text>}
            {t && <Text className="ml-2 text-xs text-muted">· {t.walk} min walk · {t.drive} min drive</Text>}
          </View>
        </View>
        <Pressable onPress={onDir} accessibilityLabel="Directions" className="ml-3 h-10 w-10 items-center justify-center rounded-2xl bg-ink">
          <Ionicons name="navigate" size={18} color="#7BE3AC" />
        </Pressable>
      </View>
    </Pressable>
  );
}

export default function Mosques() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [granted, setGranted] = useState(true);
  const [list, setList] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"map" | "list">("map");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Mosque | null>(null);
  const [center, setCenter] = useState<LngLat | null>(null);
  const [zoom, setZoom] = useState(13);

  const load = useCallback(async (origin: Coords) => {
    setLoading(true);
    setError(null);
    try {
      // Paint the first source's results immediately; the slower source
      // (usually Overpass) tops the list up once it answers.
      const found = await getNearby(origin, 5000, (partial) => {
        setList(partial);
        setLoading(false);
      });
      setList(found);
      cacheNearby(found);
    } catch (e: any) {
      const cached = getCachedNearby();
      if (cached?.length) {
        setList(cached);
        setError("Offline — showing your last saved results.");
      } else {
        setError(e?.message ?? "Couldn't load mosques. Check your connection.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const { lat, lng, granted } = await getCoords();
      const origin = { lat, lng };
      setCoords(origin);
      setGranted(granted);
      setCenter([lng, lat]);
      load(origin);
    })();
  }, [load]);

  const onSearch = async () => {
    if (!coords) return;
    const term = query.trim();
    if (!term) return load(coords);
    setLoading(true);
    setError(null);
    try {
      const found = await searchByName(term, coords);
      setList(found);
      if (found[0]) {
        setCenter([found[0].longitude, found[0].latitude]);
        setZoom(14);
        setSelected(found[0]);
      }
      if (!found.length) setError(`No mosques found for "${term}".`);
    } catch (e: any) {
      setError(e?.message ?? "Search failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const select = (m: Mosque) => {
    setSelected(m);
    setCenter([m.longitude, m.latitude]);
    setZoom(16);
  };

  const recenter = () => {
    if (!coords) return;
    setSelected(null);
    setCenter([coords.lng, coords.lat]);
    setZoom(13);
  };

  const dir = (m: Mosque) => Linking.openURL(mapsDirUrl(m.latitude, m.longitude, "driving")).catch(() => {});
  const open = (m: Mosque) => router.push(`/mosque/${encodeURIComponent(m.id)}`);

  return (
    <Screen bottom mini={false}>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-[17px] font-bold text-ink">Mosque Finder</Text>
        <Pressable onPress={() => router.push("/mosque/favourites")} accessibilityLabel="Saved mosques" className="h-11 w-11 items-center justify-center">
          <Ionicons name="star-outline" size={22} color="#0B3B27" />
        </Pressable>
      </View>

      <View className="mt-1 px-4">
        <View className="h-11 flex-row items-center rounded-2xl border border-line bg-white/80 px-3">
          <Ionicons name="search" size={18} color="#4F6B5D" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={onSearch}
            returnKeyType="search"
            placeholder="Search mosque, area or city"
            placeholderTextColor="#4F6B5D"
            className="ml-2 flex-1 text-ink"
          />
          {query.length > 0 && (
            <Pressable onPress={() => { setQuery(""); if (coords) load(coords); }} accessibilityLabel="Clear search" className="p-1">
              <Ionicons name="close-circle" size={18} color="#4F6B5D" />
            </Pressable>
          )}
        </View>
      </View>

      <View className="mt-3 mb-2 flex-row items-center justify-between px-4">
        <View className="flex-row rounded-2xl border border-line bg-white/70 p-1">
          {(["map", "list"] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} className={`rounded-xl px-4 py-1.5 ${mode === m ? "bg-ink" : ""}`}>
              <Text className={`text-[13px] font-semibold ${mode === m ? "text-white" : "text-ink"}`}>{m === "map" ? "Map" : "List"}</Text>
            </Pressable>
          ))}
        </View>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Pressable onPress={recenter} accessibilityLabel="My location" className="h-9 w-9 items-center justify-center rounded-full border border-line bg-white/70">
            <Ionicons name="locate-outline" size={18} color="#0F7A49" />
          </Pressable>
          <Pressable onPress={() => router.push("/mosque/add")} accessibilityLabel="Add a mosque" className="h-9 w-9 items-center justify-center rounded-full bg-ink">
            <Ionicons name="add" size={20} color="#7BE3AC" />
          </Pressable>
        </View>
      </View>

      {mode === "map" ? (
        <View className="mx-4 mb-2 flex-1 overflow-hidden rounded-3xl border border-line">
          {center && (
            <Map style={{ flex: 1 }} mapStyle={MAP_STYLE} logo={false}>
              <Camera center={center} zoom={zoom} duration={600} />
              {granted && coords && (
                <Marker id="me" lngLat={[coords.lng, coords.lat]} anchor="center">
                  <View className="h-4 w-4 rounded-full border-2 border-white bg-[#1D6FE0]" />
                </Marker>
              )}
              {list.map((m) => (
                <Marker key={m.id} id={m.id} lngLat={[m.longitude, m.latitude]} anchor="bottom">
                  <Pressable onPress={() => select(m)}>
                    <View className="items-center">
                      <View className={`h-8 w-8 items-center justify-center rounded-full border-2 ${selected?.id === m.id ? "border-white bg-ink" : "border-[#0F7A49] bg-white"}`}>
                        <Ionicons name="moon" size={15} color={selected?.id === m.id ? "#fff" : "#0F7A49"} />
                      </View>
                      <View className="h-2 w-0.5 bg-[#0F7A49]" />
                    </View>
                  </Pressable>
                </Marker>
              ))}
            </Map>
          )}

          {loading && (
            <View className="absolute left-0 right-0 top-3 items-center">
              <View className="flex-row items-center rounded-full border border-line bg-white/90 px-4 py-2">
                <ActivityIndicator size="small" color="#0F7A49" />
                <Text className="ml-2 text-xs font-semibold text-ink">Finding mosques…</Text>
              </View>
            </View>
          )}
          {!loading && error && (
            <View className="absolute left-0 right-0 top-3 items-center px-4">
              <View className="rounded-2xl border border-line bg-white/90 px-4 py-2">
                <Text className="text-center text-xs text-muted">{error}</Text>
              </View>
            </View>
          )}

          {selected && (
            <View className="absolute left-3 right-3 bottom-3">
              <MosqueCard m={selected} onOpen={() => open(selected)} onDir={() => dir(selected)} />
            </View>
          )}
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(m) => m.id}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <View className="h-2" />}
          ListHeaderComponent={error ? <Text className="mb-2 text-xs text-muted">{error}</Text> : null}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator className="mt-10" color="#0F7A49" />
            ) : (
              <Text className="mt-10 text-center text-muted">{error ?? "No mosques found nearby."}</Text>
            )
          }
          renderItem={({ item }) => <MosqueCard m={item} onOpen={() => open(item)} onDir={() => dir(item)} />}
        />
      )}
    </Screen>
  );
}
