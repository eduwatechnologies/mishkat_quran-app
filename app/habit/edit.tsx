import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { Frequency, InputType, createHabit, deleteHabit, getHabit, updateHabit } from "@/services/habits";
import { scheduleAll } from "@/services/notifications";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = [4, 5, 6, 7, 8, 12, 15, 18, 19, 20, 21, 22];
const MINUTES = [0, 15, 30, 45];

const hr = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

const back = (id: string | null) =>
  router.canGoBack() ? router.back() : router.replace(id ? `/habit/${encodeURIComponent(id)}` : "/(tabs)/habits");

type Mode = "daily" | "weekdays" | "weekly";

export default function HabitEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const habitId = id ? decodeURIComponent(id) : null;
  const existing = habitId ? getHabit(habitId) : null;

  const [name, setName] = useState(existing?.name ?? "");
  const [inputType, setInputType] = useState<InputType>(existing?.inputType ?? "checkbox");
  const [target, setTarget] = useState(String(existing?.target ?? 1));
  const [mode, setMode] = useState<Mode>(existing?.frequency.kind ?? "daily");
  const [days, setDays] = useState<number[]>(existing?.frequency.kind === "weekdays" ? existing.frequency.days : [1, 2, 3, 4, 5]);
  const [weekday, setWeekday] = useState(existing?.frequency.kind === "weekly" ? existing.frequency.day : 5);
  const [remind, setRemind] = useState(!!existing?.reminderTime);
  const [hour, setHour] = useState(existing?.reminderTime ? Number(existing.reminderTime.split(":")[0]) : 20);
  const [minute, setMinute] = useState(existing?.reminderTime ? Number(existing.reminderTime.split(":")[1]) : 0);

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return Alert.alert("Name required", "Give your habit a name.");
    const freq: Frequency =
      mode === "daily" ? { kind: "daily" } : mode === "weekdays" ? { kind: "weekdays", days } : { kind: "weekly", day: weekday };
    if (mode === "weekdays" && days.length === 0) return Alert.alert("Pick a day", "Choose at least one day of the week.");
    const tgt = inputType === "counter" ? Math.max(1, parseInt(target, 10) || 1) : 1;
    const reminderTime = remind ? `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` : null;

    if (existing) {
      updateHabit(existing.id, { name: trimmed, inputType, target: tgt, frequency: freq, reminderTime });
      scheduleAll().catch(() => {});
      back(existing.id);
    } else {
      createHabit({ name: trimmed, inputType, target: tgt, frequency: freq, reminderTime });
      scheduleAll().catch(() => {});
      back(null);
    }
  };

  const onDelete = () =>
    Alert.alert("Delete this habit?", "Its history will be removed from this device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { if (existing) deleteHabit(existing.id); back(null); } },
    ]);

  const seg = (on: boolean) => `flex-1 items-center justify-center rounded-2xl py-2.5 ${on ? "bg-ink" : "bg-white/70 border border-line"}`;
  const segText = (on: boolean) => `text-[13px] font-semibold ${on ? "text-white" : "text-ink"}`;

  return (
    <Screen bottom>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => back(existing?.id ?? null)} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#0B3B27" /></Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">{existing ? "Edit habit" : "New habit"}</Text>
        <View className="w-11" />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-5 mb-2">NAME</Text>
        <View className="mx-4 rounded-[20px] border border-line bg-white/75 px-4">
          <TextInput value={name} onChangeText={setName} placeholder="e.g. Read a page of Tafsir" placeholderTextColor="#4F6B5D"
            className="py-3.5 text-ink text-[15px]" />
        </View>

        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-6 mb-2">HOW DO YOU TRACK IT?</Text>
        <View className="mx-4 flex-row gap-2">
          <Pressable onPress={() => setInputType("checkbox")} className={seg(inputType === "checkbox")}><Text className={segText(inputType === "checkbox")}>Yes / No</Text></Pressable>
          <Pressable onPress={() => setInputType("counter")} className={seg(inputType === "counter")}><Text className={segText(inputType === "counter")}>Count</Text></Pressable>
        </View>

        {inputType === "counter" && (
          <View className="mx-4 mt-3 flex-row items-center rounded-[20px] border border-line bg-white/75 px-4 py-3">
            <Text className="flex-1 text-ink text-[15px]">Daily target</Text>
            <TextInput value={target} onChangeText={(t) => setTarget(t.replace(/[^0-9]/g, ""))} keyboardType="number-pad"
              className="w-16 text-right text-ink text-[17px] font-bold" />
          </View>
        )}

        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-6 mb-2">HOW OFTEN?</Text>
        <View className="mx-4 flex-row gap-2">
          {(["daily", "weekdays", "weekly"] as Mode[]).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} className={seg(mode === m)}>
              <Text className={segText(mode === m)}>{m === "daily" ? "Daily" : m === "weekdays" ? "Days" : "Weekly"}</Text>
            </Pressable>
          ))}
        </View>

        {mode === "weekdays" && (
          <View className="mx-4 mt-3 flex-row justify-between rounded-[20px] border border-line bg-white/75 px-3 py-3">
            {DAYS.map((d, i) => (
              <Pressable key={i} onPress={() => toggleDay(i)} className={`h-10 w-10 items-center justify-center rounded-full ${days.includes(i) ? "bg-ink" : "bg-[#EEF3F0] border border-line"}`}>
                <Text className={`text-[12px] font-semibold ${days.includes(i) ? "text-white" : "text-ink"}`}>{d[0]}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {mode === "weekly" && (
          <View className="mx-4 mt-3 flex-row justify-between rounded-[20px] border border-line bg-white/75 px-3 py-3">
            {DAYS.map((d, i) => (
              <Pressable key={i} onPress={() => setWeekday(i)} className={`h-10 w-10 items-center justify-center rounded-full ${weekday === i ? "bg-ink" : "bg-[#EEF3F0] border border-line"}`}>
                <Text className={`text-[12px] font-semibold ${weekday === i ? "text-white" : "text-ink"}`}>{d[0]}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Text className="text-brand text-xs font-bold tracking-wide px-5 mt-6 mb-2">REMINDER</Text>
        <Pressable onPress={() => setRemind((v) => !v)} className="mx-4 flex-row items-center rounded-[20px] border border-line bg-white/75 px-4 py-3.5">
          <Ionicons name="notifications-outline" size={22} color="#0F7A49" />
          <Text className="flex-1 ml-3 text-ink text-[15px]">Remind me</Text>
          <View className={`h-6 w-6 items-center justify-center rounded-full ${remind ? "bg-deep" : "bg-[#EEF3F0] border border-line"}`}>
            {remind && <Ionicons name="checkmark" size={15} color="#fff" />}
          </View>
        </Pressable>

        {remind && (
          <View className="mx-4 mt-3 rounded-[20px] border border-line bg-white/75 p-4">
            <Text className="text-muted text-xs mb-2">Hour</Text>
            <View className="flex-row flex-wrap gap-1.5">
              {HOURS.map((h) => (
                <Pressable key={h} onPress={() => setHour(h)} className={`h-10 w-12 items-center justify-center rounded-xl ${h === hour ? "bg-ink" : "bg-tint"}`}>
                  <Text className={`text-[13px] font-bold ${h === hour ? "text-white" : "text-brand"}`}>{hr(h)}</Text>
                </Pressable>
              ))}
            </View>
            <Text className="text-muted text-xs mb-2 mt-3">Minute</Text>
            <View className="flex-row gap-1.5">
              {MINUTES.map((m) => (
                <Pressable key={m} onPress={() => setMinute(m)} className={`h-10 w-12 items-center justify-center rounded-xl ${m === minute ? "bg-ink" : "bg-tint"}`}>
                  <Text className={`text-[13px] font-bold ${m === minute ? "text-white" : "text-brand"}`}>{String(m).padStart(2, "0")}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <Pressable onPress={save} className="mx-4 mt-6 items-center rounded-2xl bg-ink py-4">
          <Text className="text-white font-bold text-[15px]">{existing ? "Save changes" : "Create habit"}</Text>
        </Pressable>

        {existing && (
          <Pressable onPress={onDelete} className="items-center mt-4 py-3"><Text className="text-[#B5504F] font-semibold">Delete habit</Text></Pressable>
        )}
      </ScrollView>
    </Screen>
  );
}
