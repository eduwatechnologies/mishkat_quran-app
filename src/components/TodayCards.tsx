import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, NativeScrollEvent, NativeSyntheticEvent, Pressable, Text, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCached } from "@/hooks/useCached";
import { dateKey, getEventsToday, getNames, getPrayToday, pick } from "@/api/islamic";
import { juzOfDay, juzRoute } from "@/services/juz";

type Card = { key: string; node: React.ReactNode };

const AUTO_MS = 6000;

const dayOfYear = () => {
  const n = new Date();
  return Math.floor((n.getTime() - new Date(n.getFullYear(), 0, 0).getTime()) / 86400000);
};

export function TodayCards() {
  const d = dateKey();
  const pray = useCached(`pray:${d}`, () => getPrayToday(d)).data;
  const events = useCached(`events:${d}`, () => getEventsToday(d)).data;
  const names = useCached("names", getNames).data;
  const { width } = useWindowDimensions();
  const [active, setActive] = useState(0);

  const day = pray?.day;
  const recitations = day ? day.adhkaars.length + day.duas.length + day.salawaats.length : 0;
  const ev = events?.events[0];
  const nameOfDay = names && names.length ? names[dayOfYear() % names.length] : null;
  const juz = juzOfDay();

  const items = useMemo(() => {
    const arr: Card[] = [
      {
        key: "devotion",
        node: (
          <Pressable onPress={() => router.push("/today")} className="mx-4 rounded-3xl border border-line bg-white/75 p-4">
            <Text className="text-brand text-[11px] font-bold tracking-wide">{day?.name ? "TODAY'S DEVOTION" : "NEXT BLESSED DAY"}</Text>
            <Text className="text-ink text-[17px] font-bold mt-0.5">
              {day?.name ? pick(day.name) : pray?.next ? `${pick(pray.next.name)} · ${pick(pray.next.month.name)} ${pray.next.number}` : "Loading…"}
            </Text>
            <Text className="text-muted text-[13px] mt-0.5">
              {day ? (recitations || day.salaats.length ? `${day.salaats.length} prayers · ${recitations} recitations` : "Tap for what to do today") : "Hijri calendar, prayers and recitations"}
            </Text>
          </Pressable>
        ),
      },
    ];

    if (ev || events?.next) {
      const e = ev ?? events?.next;
      const years = [e?.year?.hijri && `${e.year.hijri} AH`, e?.year?.gregorian && `${e.year.gregorian} CE`].filter(Boolean).join(" · ");
      arr.push({
        key: "history",
        node: (
          <Pressable onPress={() => router.push("/today")} className="mx-4 rounded-3xl border border-line bg-white/75 p-4">
            <Text className="text-brand text-[11px] font-bold tracking-wide">{ev ? "ON THIS DAY IN ISLAMIC HISTORY" : "NEXT IN ISLAMIC HISTORY"}</Text>
            <Text className="text-ink text-[17px] font-bold mt-0.5">{e ? pick(e.title) : "—"}</Text>
            {!!years && <Text className="text-muted text-[13px] mt-0.5">{years}</Text>}
          </Pressable>
        ),
      });
    }

    if (nameOfDay) {
      arr.push({
        key: "names",
        node: (
          <Pressable onPress={() => router.push("/names")} className="mx-4 flex-row items-center rounded-3xl bg-[#0B3B27] p-4">
            <View className="flex-1">
              <Text className="text-[#7BE3AC] text-[11px] font-bold tracking-wide">NAME OF ALLAH · {nameOfDay.number}/99</Text>
              <Text className="text-[#E9FBF1] text-base font-semibold mt-0.5">{nameOfDay.transliteration}</Text>
              <Text className="text-[#BFE3CF] text-[13px]">{nameOfDay.meaning}</Text>
            </View>
            <Text className="font-amiri text-[34px] text-[#E9FBF1]">{nameOfDay.name}</Text>
            <Ionicons name="chevron-forward" size={18} color="#7BE3AC" style={{ marginLeft: 8 }} />
          </Pressable>
        ),
      });
    }

    if (juz) {
      arr.push({
        key: "juz",
        node: (
          <Pressable onPress={() => router.push(juzRoute(juz))} className="mx-4 flex-row items-center rounded-3xl bg-[#0B3B27] p-4">
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl bg-[#12432F]">
              <Text className="text-[#7BE3AC] text-[15px] font-bold">{juz.juz}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-[#7BE3AC] text-[11px] font-bold tracking-wide">TODAY'S JUZ · {juz.juz}/30</Text>
              <Text className="text-[#E9FBF1] text-base font-semibold mt-0.5">Read Juz {juz.juz}</Text>
              <Text className="text-[#BFE3CF] text-[13px]">Starts at {juz.englishName} {juz.surah}:{juz.ayah}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#7BE3AC" />
          </Pressable>
        ),
      });
    }

    return arr;
  }, [day, pray, recitations, ev, events, nameOfDay, juz]);

  const listRef = useRef<FlatList<Card>>(null);
  const idx = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const advance = useCallback(() => {
    const n = items.length;
    if (n < 2) return;
    const next = (idx.current + 1) % n;
    idx.current = next;
    setActive(next);
    listRef.current?.scrollToOffset({ offset: next * width, animated: true });
  }, [items.length, width]);

  const restart = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    if (items.length < 2) return;
    timer.current = setInterval(advance, AUTO_MS);
  }, [advance, items.length]);

  useEffect(() => {
    restart();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [restart]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    idx.current = i;
    if (i !== active) setActive(i);
    restart();
  };

  return (
    <View className="mt-3">
      <FlatList
        ref={listRef}
        data={items}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(i) => i.key}
        onMomentumScrollEnd={onEnd}
        renderItem={({ item }) => <View style={{ width }}>{item.node}</View>}
      />
      {items.length > 1 && (
        <View className="mt-2.5 flex-row justify-center">
          {items.map((it, i) => (
            <View key={it.key} className={`h-1.5 rounded-full ${i === active ? "w-4 bg-brand" : "w-1.5 bg-[#CFE7D9]"} ${i ? "ml-1.5" : ""}`} />
          ))}
        </View>
      )}
    </View>
  );
}
