import { ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { ShareCardModal } from "@/components/ShareCardModal";
import { useCached } from "@/hooks/useCached";
import { CalEvent, Recitation, dateKey, getEventDescription, getEventsToday, getPrayToday, pick, pickList, pickProse } from "@/api/islamic";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="mt-5">
    <Text className="text-ink text-[17px] font-bold px-5 mb-2">{title}</Text>
    {children}
  </View>
);

function RecitationCard({ r }: { r: Recitation }) {
  return (
    <View className="mx-4 mb-2.5 rounded-[20px] border border-line bg-white/75 p-4">
      <Text className="text-brand text-xs font-bold">{pick(r.name)}</Text>
      <Text className="font-amiri text-[26px] leading-[52px] text-ink text-right" style={{ writingDirection: "rtl" }}>{r.formula}</Text>
      {r.translations && <Text className="text-[#2F4F41] text-sm leading-5">{pick(r.translations, ["en", "ar-Latn"])}</Text>}
      {r.source && <Text className="text-muted text-xs mt-1.5">Source: {r.source}</Text>}
    </View>
  );
}

function EventCard({ e }: { e: CalEvent }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const toggle = () => {
    setOpen(!open);
    if (!text) getEventDescription(e.slug).then((t) => setText(t || "No further details.")).catch(() => setText("Couldn't load details."));
  };
  const year = [e.year?.hijri && `${e.year.hijri} AH`, e.year?.gregorian && `${e.year.gregorian} CE`].filter(Boolean).join(" · ");
  return (
    <Pressable onPress={toggle} className="mx-4 mb-2.5 rounded-[20px] border border-line bg-white/75 p-4">
      <View className="flex-row items-center">
        <Text className="flex-1 text-ink text-[15px] font-semibold">{pick(e.title)}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color="#4F6B5D" />
      </View>
      {!!year && <Text className="text-brand text-xs font-semibold mt-0.5">{year}</Text>}
      {open && (text ? <Text className="text-[#2F4F41] text-sm leading-5 mt-2">{text}</Text> : <ActivityIndicator color="#0F7A49" style={{ marginTop: 8 }} />)}
    </Pressable>
  );
}

export default function Today() {
  const d = dateKey();
  const pray = useCached(`pray:${d}`, () => getPrayToday(d));
  const events = useCached(`events:${d}`, () => getEventsToday(d));
  const day = pray.data?.day;
  const h = pray.data?.date.hijri;
  const evs = events.data?.events ?? [];
  const [share, setShare] = useState(false);

  const hijriLabel = h && pray.data?.month ? `${h.day} ${pick(pray.data.month.name)} ${h.year}` : "";
  const shareArabic = day ? (day.duas[0]?.formula ?? day.adhkaars[0]?.formula ?? day.salawaats[0]?.formula ?? "") : "";
  const shareBody = day ? (pickProse(day.description) || pickProse(day.what_to_do)) : "";

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text className="text-ink text-[17px] font-bold">Today in Islam</Text>
          {h && pray.data?.month && <Text className="text-muted text-xs">{h.day} {pick(pray.data.month.name)} {h.year}</Text>}
        </View>
        {day?.name ? (
          <Pressable onPress={() => setShare(true)} accessibilityLabel="Share today's devotion" className="h-11 w-11 items-center justify-center">
            <Ionicons name="share-social-outline" size={22} color="#0B3B27" />
          </Pressable>
        ) : (
          <View className="w-11" />
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {pray.loading && <ActivityIndicator color="#0F7A49" style={{ marginTop: 40 }} />}
        {pray.error && <Text className="text-[#B5504F] text-center mt-10 px-8">Couldn't load today's devotion. Check your internet.</Text>}

        {pray.data && !day && (
          <Section title="Devotion">
            <Text className="text-muted px-5">No special devotions are recorded for today.</Text>
            {pray.data.next && <Text className="text-ink px-5 mt-2 font-semibold">Next blessed day: {pick(pray.data.next.name)} · {pick(pray.data.next.month.name)} {pray.data.next.number}</Text>}
          </Section>
        )}

        {day?.name && (
          <View className="px-5 mt-4">
            <Text className="text-ink text-2xl font-bold">{pick(day.name)}</Text>
            {!!pickProse(day.description) && <Text className="text-[#2F4F41] text-sm leading-5 mt-2">{pickProse(day.description)}</Text>}
          </View>
        )}
        {!!pickProse(day?.what_to_do) && (
          <Section title="What to do"><Text className="text-[#2F4F41] text-sm leading-5 px-5">{pickProse(day?.what_to_do)}</Text></Section>
        )}

        {!!day?.salaats.length && (
          <Section title="Prayers">
            {day.salaats.map((s, i) => (
              <View key={i} className="mx-4 mb-2.5 rounded-[20px] border border-line bg-white/75 p-4">
                <Text className="text-ink text-[15px] font-semibold">{pick(s.name)}</Text>
                {!!pickList(s.highlights).length && <Text className="text-brand text-xs font-semibold mt-0.5">{pickList(s.highlights).join(" · ")}</Text>}
                {!!s.note && <Text className="text-[#2F4F41] text-sm mt-1">{s.note}</Text>}
                {!!s.times?.length && <Text className="text-muted text-xs mt-1">Best time: {s.times.map((t) => t.label).join(", ")}</Text>}
              </View>
            ))}
          </Section>
        )}
        {!!day?.adhkaars.length && <Section title="Adhkār">{day.adhkaars.map((r) => <RecitationCard key={r.slug} r={r} />)}</Section>}
        {!!day?.duas.length && <Section title="Duʿās">{day.duas.map((r) => <RecitationCard key={r.slug} r={r} />)}</Section>}
        {!!day?.salawaats.length && <Section title="Ṣalawāt">{day.salawaats.map((r) => <RecitationCard key={r.slug} r={r} />)}</Section>}

        <Section title="On this day in history">
          {events.loading && <ActivityIndicator color="#0F7A49" />}
          {events.data && !evs.length && (
            <Text className="text-muted px-5">
              No events recorded for today.{events.data.next ? ` Next: ${pick(events.data.next.title)}.` : ""}
            </Text>
          )}
          {evs.map((e) => <EventCard key={e.slug} e={e} />)}
        </Section>
      </ScrollView>

      <ShareCardModal
        visible={share}
        onClose={() => setShare(false)}
        heading={day?.name ? pick(day.name) : undefined}
        headerRight={hijriLabel}
        arabic={shareArabic}
        body={shareBody}
        badge="Today's Devotion"
        maxBodyLines={7}
        shareLabel="Share devotion"
      />
    </Screen>
  );
}
