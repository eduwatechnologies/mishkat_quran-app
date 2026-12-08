import { ReactNode, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Linking, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import Constants from "expo-constants";
import * as IntentLauncher from "expo-intent-launcher";
import { requestPinWidget } from "react-native-android-widget";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { useCached } from "@/hooks/useCached";
import { useReciters } from "@/hooks/useReciters";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";
import { getTranslationEditions } from "@/api/quranApi";
import { Settings, useSettings } from "@/store/settings";
import { usePlayer } from "@/services/audio";
// [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
// import { isCombinedEdition } from "@/services/audio";
import { changeTranslation } from "@/services/translation";
import { scheduleAll } from "@/services/notifications";

import { evaluateKahf } from "@/services/kahf";
import { refreshWidget } from "@/services/widget";
import { useDownloads } from "@/services/downloads";
import { PRIVACY_URL } from "@/config";

const METHODS = [
  { id: "3", label: "Muslim World League" },
  { id: "2", label: "ISNA (North America)" },
  { id: "5", label: "Egyptian General Authority" },
  { id: "4", label: "Umm al-Qura (Makkah)" },
  { id: "1", label: "Karachi (Univ. of Islamic Sciences)" },
  { id: "15", label: "Moonsighting Committee" },
];
const SIZES = [{ l: "S", v: 26 }, { l: "M", v: 30 }, { l: "L", v: 34 }, { l: "XL", v: 40 }];
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

type Item = { id: string; label: string; sub?: string };

function Picker({ title, items, value, onSelect, onClose, searchable }: {
  title: string; items: Item[]; value: string; onSelect: (id: string) => void; onClose: () => void; searchable?: boolean;
}) {
  const [q, setQ] = useState("");
  const shown = q ? items.filter((i) => `${i.label} ${i.sub ?? ""}`.toLowerCase().includes(q.toLowerCase())) : items;
  return (
    <>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={onClose} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">{title}</Text>
        <View className="w-11" />
      </View>
      {searchable && (
        <TextInput value={q} onChangeText={setQ} placeholder="Search language or name" placeholderTextColor="#4F6B5D"
          className="mx-4 my-2 h-11 rounded-2xl bg-white/80 border border-line px-4 text-ink" />
      )}
      <FlatList
        data={shown}
        keyExtractor={(i) => i.id}
        ListEmptyComponent={<ActivityIndicator color="#0F7A49" style={{ marginTop: 40 }} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => onSelect(item.id)} className="flex-row items-center px-6 py-3.5">
            <View className="flex-1">
              <Text className={`text-base ${item.id === value ? "text-brand font-bold" : "text-ink"}`}>{item.label}</Text>
              {!!item.sub && <Text className="text-muted text-xs">{item.sub}</Text>}
            </View>
            {item.id === value && <Ionicons name="checkmark" size={20} color="#0F7A49" />}
          </Pressable>
        )}
      />
    </>
  );
}

const hr = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const hr12 = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function TimePicker({ title, value, auto, onPick, onClear, onClose }: {
  title: string; value: string; auto?: string; onPick: (v: string) => void; onClear: () => void; onClose: () => void;
}) {
  const [h, m] = value.split(":").map(Number);
  const cell = (on: boolean) => `h-10 w-12 items-center justify-center rounded-xl ${on ? "bg-ink" : "bg-tint"}`;
  const label = (on: boolean) => `text-[13px] font-bold ${on ? "text-white" : "text-brand"}`;
  return (
    <>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={onClose} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">{title}</Text>
        <View className="w-11" />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="mx-4 mt-2 rounded-[20px] border border-line bg-white/75 p-4">
          <Text className="text-muted text-xs mb-2">Hour</Text>
          <View className="flex-row flex-wrap gap-1.5">
            {HOURS.map((v) => (
              <Pressable key={v} onPress={() => onPick(`${String(v).padStart(2, "0")}:${String(m).padStart(2, "0")}`)} className={cell(v === h)}>
                <Text className={label(v === h)}>{hr(v)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View className="mx-4 mt-3 rounded-[20px] border border-line bg-white/75 p-4">
          <Text className="text-muted text-xs mb-2">Minute</Text>
          <View className="flex-row flex-wrap gap-1.5">
            {MINUTES.map((v) => (
              <Pressable key={v} onPress={() => onPick(`${String(h).padStart(2, "0")}:${String(v).padStart(2, "0")}`)} className={cell(v === m)}>
                <Text className={label(v === m)}>{String(v).padStart(2, "0")}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {!!auto && (
          <Pressable onPress={onClear} className="mx-4 mt-4 flex-row items-center rounded-2xl border border-line bg-white/75 px-4 py-3.5">
            <Ionicons name="refresh-outline" size={20} color="#0F7A49" />
            <Text className="ml-3 text-ink text-sm font-semibold">Use calculated time ({auto})</Text>
          </Pressable>
        )}
      </ScrollView>
    </>
  );
}

const Hours = ({ value, options, onPick }: { value: number; options: number[]; onPick: (h: number) => void }) => (
  <View className="flex-row gap-1.5">
    {options.map((h) => (
      <Pressable key={h} onPress={() => onPick(h)} className={`rounded-full px-3 py-2 ${h === value ? "bg-ink" : "bg-tint"}`}>
        <Text className={`text-xs font-bold ${h === value ? "text-white" : "text-brand"}`}>{hr(h)}</Text>
      </Pressable>
    ))}
  </View>
);

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="mt-5">
    <Text className="text-brand text-xs font-bold tracking-wide px-5 mb-2">{title.toUpperCase()}</Text>
    <View className="mx-4 rounded-[20px] border border-line bg-white/75 px-4">{children}</View>
  </View>
);
const Row = ({ label, children, onPress }: { label: string; children?: ReactNode; onPress?: () => void }) => (
  <Pressable onPress={onPress} disabled={!onPress} className="min-h-[52px] flex-row items-center border-b border-line/60 py-2 last:border-b-0">
    <Text className="flex-1 text-ink text-[15px]">{label}</Text>
    {children}
  </Pressable>
);

type TimeTarget = { kind: "prayer"; name: string } | { kind: "kahf"; edge: "start" | "end" };

export default function SettingsScreen() {
  const s = useSettings();
  const reciter = usePlayer((p) => p.reciter);
  const setReciter = usePlayer((p) => p.setReciter);
  // [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
  // const translationAudio = usePlayer((p) => isCombinedEdition(p.reciter));
  // const toggleTranslationAudio = usePlayer((p) => p.toggleTranslationAudio);
  const reciters = useReciters();
  const translations = useCached("translations", getTranslationEditions).data ?? [];
  const { timings, calc, manual } = usePrayerTimes();
  const [picker, setPicker] = useState<"translation" | "reciter" | "method" | null>(null);
  const [timeTarget, setTimeTarget] = useState<TimeTarget | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const trName = translations.find((t) => t.identifier === s.translation);
  const reciterName = reciters.find((r) => r.identifier === reciter)?.englishName ?? reciter;
  const methodName = METHODS.find((m) => m.id === String(s.method))?.label ?? `Method ${s.method}`;

  const applyTranslation = async (id: string) => {
    setPicker(null);
    if (id === s.translation) return;
    try { setBusy("Downloading translation…"); await changeTranslation(id, setBusy); }
    catch { Alert.alert("Couldn't change translation", "Check your internet and try again."); }
    finally { setBusy(null); }
  };
  const reschedule = async () => {
    refreshWidget().catch(() => {});
    const r = await scheduleAll(true);
    if (r === "denied") { s.update({ notify: false, readingReminder: false, fridayReminder: false, ayahOfDay: false, morningJuz: false }); Alert.alert("Notifications are off", "Allow notifications for this app in your phone settings to get prayer reminders."); }
  };
  const change = async (p: Partial<Settings>) => { s.update(p); await reschedule(); };
  const toggleNotify = (v: boolean) => change({ notify: v });
  const togglePrayer = async (p: string, v: boolean) => { s.update({ notifyPrayers: { ...s.notifyPrayers, [p]: v } }); await reschedule(); };
  const setTime = (v: string) => {
    if (!timeTarget) return;
    if (timeTarget.kind === "prayer") s.update({ prayerOverrides: { ...s.prayerOverrides, [timeTarget.name]: v } });
    else s.update(timeTarget.edge === "start" ? { kahfStart: v } : { kahfEnd: v });
  };
  const clearTime = () => {
    if (timeTarget?.kind !== "prayer") return;
    const next = { ...s.prayerOverrides };
    delete next[timeTarget.name];
    s.update({ prayerOverrides: next });
  };
  const closeTime = async () => { setTimeTarget(null); await reschedule(); };
  const pkg = Constants.expoConfig?.android?.package;
  const openAndroid = async (action: string, withPkg = true) => {
    try { await IntentLauncher.startActivityAsync(action, withPkg && pkg ? { data: `package:${pkg}` } : undefined); }
    catch { Alert.alert("Couldn't open that screen", "Open your phone Settings, then Apps, choose this app, and look for Battery."); }
  };
  const addWidget = async () => {
    const ok = await requestPinWidget({ widgetName: "NextPrayer" });
    if (!ok) Alert.alert("Add it manually", "Long-press your home screen, tap Widgets, then choose Mishkat and Next Prayer.");
  };
  const clearAudio = () =>
    Alert.alert("Delete downloaded audio?", "All downloaded recitations will be removed from your phone.", [
      { text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => useDownloads.getState().clearAll() },
    ]);

  return (
    <Screen bottom>
      {picker === "translation" ? (
        <Picker title="Translation" searchable value={s.translation} onClose={() => setPicker(null)} onSelect={applyTranslation}
          items={translations.map((t) => ({ id: t.identifier, label: t.englishName, sub: `${t.language.toUpperCase()} · ${t.name}` }))} />
      ) : picker === "reciter" ? (
        <Picker title="Reciter" value={reciter} onClose={() => setPicker(null)} onSelect={(id) => { setPicker(null); setReciter(id); }}
          items={reciters.map((r) => ({ id: r.identifier, label: r.englishName }))} />
      ) : picker === "method" ? (
        <Picker title="Calculation method" value={String(s.method)} onClose={() => setPicker(null)}
          onSelect={(id) => { setPicker(null); s.update({ method: Number(id) }); setTimeout(reschedule, 0); }} items={METHODS} />
      ) : timeTarget ? (
        <TimePicker
          title={timeTarget.kind === "prayer" ? timeTarget.name : timeTarget.edge === "start" ? "Al-Kahf starts" : "Al-Kahf stops"}
          value={timeTarget.kind === "prayer"
            ? manual[timeTarget.name] ?? timings?.[timeTarget.name] ?? "05:00"
            : timeTarget.edge === "start" ? s.kahfStart : s.kahfEnd}
          auto={timeTarget.kind === "prayer" && manual[timeTarget.name] ? calc?.[timeTarget.name] : undefined}
          onPick={setTime}
          onClear={clearTime}
          onClose={closeTime}
        />
      ) : (
        <>
          <View className="flex-row items-center px-3 pt-1">
            <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
            <Text className="flex-1 text-center text-ink text-[17px] font-bold">Settings</Text>
            <View className="w-11" />
          </View>
          {busy && <View className="mx-4 mt-2 flex-row items-center rounded-2xl bg-tint px-4 py-3"><ActivityIndicator color="#0F7A49" /><Text className="ml-3 text-ink text-sm font-semibold">{busy}</Text></View>}

          <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
            <Group title="Reading">
              <Row label="Arabic text size">
                <View className="flex-row gap-1.5">
                  {SIZES.map((z) => (
                    <Pressable key={z.l} onPress={() => s.update({ arabicSize: z.v })} className={`h-10 w-10 items-center justify-center rounded-full ${s.arabicSize === z.v ? "bg-ink" : "bg-tint"}`}>
                      <Text className={`text-[13px] font-bold ${s.arabicSize === z.v ? "text-white" : "text-brand"}`}>{z.l}</Text>
                    </Pressable>
                  ))}
                </View>
              </Row>
              <Row label="Show translation"><Switch value={s.showTranslation} onValueChange={(v) => s.update({ showTranslation: v })} trackColor={{ true: "#17885A" }} /></Row>
              {/* [TRANSLATION-AUDIO FEATURE — DISABLED] Re-enable in the next release.
              <Row label="Read translation after each ayah">
                <Switch value={translationAudio} onValueChange={() => toggleTranslationAudio()} trackColor={{ true: "#17885A" }} />
              </Row>
              <Text className="text-muted text-xs py-3 leading-5">Plays the Arabic recitation, then the English translation, for each ayah. Uses a reciter that offers a combined edition.</Text>
              */}
              <Row label="Translation" onPress={() => setPicker("translation")}>
                <Text className="text-muted text-sm mr-1 max-w-[160px]" numberOfLines={1}>{trName?.englishName ?? s.translation}</Text>
                <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
              </Row>
            </Group>

            <Group title="Prayer times">
              <Row label="Calculation method" onPress={() => setPicker("method")}>
                <Text className="text-muted text-sm mr-1 max-w-[170px]" numberOfLines={1}>{methodName}</Text>
                <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
              </Row>
              <Row label="Asr (Hanafi)"><Switch value={s.school === 1} onValueChange={(v) => { s.update({ school: v ? 1 : 0 }); setTimeout(reschedule, 0); }} trackColor={{ true: "#17885A" }} /></Row>
              <Text className="text-muted text-xs py-3 leading-5">Tap a prayer to correct its time. Your edits replace the calculated time everywhere, including reminders and the widget.</Text>
              {PRAYERS.map((p) => (
                <Row key={p} label={p} onPress={() => setTimeTarget({ kind: "prayer", name: p })}>
                  {manual[p] && <Text className="text-brand text-[11px] font-semibold mr-1.5">edited</Text>}
                  <Text className="text-muted text-sm mr-1">{timings?.[p] ?? "--:--"}</Text>
                  <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
                </Row>
              ))}
            </Group>

            <Group title="Prayer notifications">
              <Row label="Remind me at prayer time"><Switch value={s.notify} onValueChange={toggleNotify} trackColor={{ true: "#17885A" }} /></Row>
              {s.notify && PRAYERS.map((p) => (
                <Row key={p} label={p}><Switch value={!!s.notifyPrayers[p]} onValueChange={(v) => togglePrayer(p, v)} trackColor={{ true: "#17885A" }} /></Row>
              ))}
            </Group>

            <Group title="Reminders">
              <Row label="Daily reading reminder"><Switch value={s.readingReminder} onValueChange={(v) => change({ readingReminder: v })} trackColor={{ true: "#17885A" }} /></Row>
              {s.readingReminder && <Row label="Time"><Hours value={s.readingHour} options={[18, 19, 20, 21, 22]} onPick={(h) => change({ readingHour: h })} /></Row>}
              <Row label="Ayah of the day"><Switch value={s.ayahOfDay} onValueChange={(v) => change({ ayahOfDay: v })} trackColor={{ true: "#17885A" }} /></Row>
              {s.ayahOfDay && <Row label="Time"><Hours value={s.ayahHour} options={[6, 7, 9, 12]} onPick={(h) => change({ ayahHour: h })} /></Row>}
            </Group>

            <Group title="Morning Juz">
              <Row label="Random Juz every morning"><Switch value={s.morningJuz} onValueChange={(v) => change({ morningJuz: v })} trackColor={{ true: "#17885A" }} /></Row>
              {s.morningJuz && <Row label="Time"><Hours value={s.juzHour} options={[5, 6, 7, 8]} onPick={(h) => change({ juzHour: h })} /></Row>}
              <Text className="text-muted text-xs py-3 leading-5">A different Juz is chosen for you each day. The reminder opens it in the reader.</Text>
            </Group>

            <Group title="Habits">
              <Row label="Grace days per month">
                <View className="flex-row gap-1.5">
                  {[0, 1, 2, 3].map((n) => (
                    <Pressable key={n} onPress={() => s.update({ habitGraceDays: n })} className={`h-10 w-10 items-center justify-center rounded-full ${s.habitGraceDays === n ? "bg-ink" : "bg-tint"}`}>
                      <Text className={`text-[13px] font-bold ${s.habitGraceDays === n ? "text-white" : "text-brand"}`}>{n}</Text>
                    </Pressable>
                  ))}
                </View>
              </Row>
              <Text className="text-muted text-xs py-3 leading-5">Gentle streaks. Use a grace day to cover a missed day without breaking your run. Open Habits to track prayers, Quran reading and adhkār.</Text>
            </Group>

            <Group title="Friday · Surah Al-Kahf">
              <Row label="Auto-read on Fridays"><Switch value={s.kahfEnabled} onValueChange={(v) => { s.update({ kahfEnabled: v }); setTimeout(evaluateKahf, 0); }} trackColor={{ true: "#17885A" }} /></Row>
              {s.kahfEnabled && (
                <>
                  <Row label="Start" onPress={() => setTimeTarget({ kind: "kahf", edge: "start" })}>
                    <Text className="text-muted text-sm mr-1">{hr12(s.kahfStart)}</Text>
                    <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
                  </Row>
                  <Row label="Stop" onPress={() => setTimeTarget({ kind: "kahf", edge: "end" })}>
                    <Text className="text-muted text-sm mr-1">{hr12(s.kahfEnd)}</Text>
                    <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
                  </Row>
                </>
              )}
              <Row label="Jumuʿah reminder"><Switch value={s.fridayReminder} onValueChange={(v) => change({ fridayReminder: v })} trackColor={{ true: "#17885A" }} /></Row>
              <Text className="text-muted text-xs py-3 leading-5">On Fridays the app starts Surah Al-Kahf at the start time and stops it at the end time. The Jumuʿah reminder is a notification that opens the surah.</Text>
            </Group>

            {Platform.OS === "android" && (
              <Group title="Reliable reminders and widget">
                <Row label="Allow exact alarms" onPress={() => openAndroid("android.settings.REQUEST_SCHEDULE_EXACT_ALARM")}><Ionicons name="open-outline" size={20} color="#4F6B5D" /></Row>
                <Row label="Turn off battery optimization" onPress={() => openAndroid("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS", false)}><Ionicons name="open-outline" size={20} color="#4F6B5D" /></Row>
                <Row label="Open app settings" onPress={() => openAndroid("android.settings.APPLICATION_DETAILS_SETTINGS")}><Ionicons name="open-outline" size={20} color="#4F6B5D" /></Row>
                <Text className="text-muted text-xs py-3 leading-5">Many phones (Tecno, Infinix, Xiaomi, Samsung and others) also have their own Autostart or battery setting. Set this app to Allow or Unrestricted so prayer reminders arrive on time.</Text>
                <Row label="Add prayer-time widget" onPress={addWidget}><Ionicons name="add-circle-outline" size={22} color="#0F7A49" /></Row>
              </Group>
            )}

            <Group title="Audio">
              <Row label="Reciter" onPress={() => setPicker("reciter")}>
                <Text className="text-muted text-sm mr-1 max-w-[170px]" numberOfLines={1}>{reciterName}</Text>
                <Ionicons name="chevron-forward" size={18} color="#4F6B5D" />
              </Row>
              <Row label="Delete downloaded audio" onPress={clearAudio}><Ionicons name="trash-outline" size={20} color="#B5504F" /></Row>
            </Group>

            <Group title="About">
              <Row label="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})}>
                <Ionicons name="open-outline" size={20} color="#4F6B5D" />
              </Row>
            </Group>

            <Text className="text-brand text-xs text-center mt-8 px-8">A sadaqah jariyah in memory of [NAME]</Text>
            <Text className="text-muted text-[11px] text-center mt-2 px-8">Quran, audio, prayer times and Islamic calendar data from Islamic Network (AlQuran Cloud, AlAdhan, Pray and Events APIs).</Text>
          </ScrollView>
        </>
      )}
    </Screen>
  );
}
