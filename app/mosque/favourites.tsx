import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { getCoords } from "@/services/location";
import { getById, getFavourites, isDbId, nextIqamah, toggleFavourite, type Mosque } from "@/services/mosques";
import { formatDistance } from "@/services/geo";

function SavedCard({ m, onOpen, onRemove }: { m: Mosque; onOpen: () => void; onRemove: () => void }) {
  const next = nextIqamah(m.times);
  return (
    <Pressable onPress={onOpen} className="rounded-3xl border border-line bg-white p-4">
      <View className="flex-row items-start">
        <View className="flex-1 pr-1">
          <View className="flex-row items-center">
            <Text numberOfLines={1} className="shrink text-base font-bold text-ink">{m.name}</Text>
            {m.status === "verified" && <Ionicons name="checkmark-circle" size={15} color="#0F7A49" style={{ marginLeft: 4 }} />}
          </View>
          <View className="mt-1.5 flex-row items-center">
            {m.distanceM != null && <Text className="text-xs font-semibold text-brand">{formatDistance(m.distanceM)} away</Text>}
            {next ? (
              <Text className="ml-2 text-xs text-muted">· {next.label} {next.time}</Text>
            ) : (
              <Text className="ml-2 text-xs text-muted">· no times yet</Text>
            )}
          </View>
        </View>
        <Pressable onPress={onRemove} accessibilityLabel="Remove from saved" className="ml-3 h-10 w-10 items-center justify-center rounded-2xl border border-line bg-white">
          <Ionicons name="star" size={18} color="#E3A008" />
        </Pressable>
      </View>
    </Pressable>
  );
}

export default function Favourites() {
  const [list, setList] = useState<Mosque[]>(() => getFavourites());

  const load = useCallback(async () => {
    const stored = getFavourites();
    setList(stored);

    const dbOnes = stored.filter((m) => isDbId(m.id));
    if (!dbOnes.length) return;
    try {
      const { lat, lng } = await getCoords();
      const origin = { lat, lng };
      const results = await Promise.allSettled(dbOnes.map((m) => getById(m.id, origin)));
      const fresh = new Map<string, Mosque>();
      for (const r of results) {
        if (r.status === "fulfilled" && r.value) fresh.set(r.value.id, r.value);
      }
      setList(stored.map((m) => fresh.get(m.id) ?? m));
    } catch {
      // Keep the stored copy if the refresh fails.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const remove = (m: Mosque) => {
    toggleFavourite(m);
    setList(getFavourites());
  };

  return (
    <Screen bottom mini={false}>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-[17px] font-bold text-ink">Saved mosques</Text>
        <View className="w-11" />
      </View>

      <FlatList
        data={list}
        keyExtractor={(m) => m.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}
        ItemSeparatorComponent={() => <View className="h-2" />}
        ListEmptyComponent={
          <View className="mt-16 items-center px-10">
            <Ionicons name="star-outline" size={30} color="#4F6B5D" />
            <Text className="mt-3 text-center text-muted">No saved mosques yet. Tap the star on a mosque to save it here.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <SavedCard
            m={item}
            onOpen={() => router.push(`/mosque/${encodeURIComponent(item.id)}`)}
            onRemove={() => remove(item)}
          />
        )}
      />
    </Screen>
  );
}
