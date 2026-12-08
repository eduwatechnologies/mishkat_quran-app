import { db, getKv, HabitLogRow, HabitRow, setKv } from "@/db";
import { dailyGoal, TOTAL_PAGES } from "./plan";
import { ADHKAR_SETS } from "./adhkar";
import { useSettings } from "@/store/settings";

export type HabitType = "prayer" | "quran" | "adhkar" | "custom";
export type InputType = "checkbox" | "counter";
export type Frequency =
  | { kind: "daily" }
  | { kind: "weekdays"; days: number[] } // 0 = Sunday … 6 = Saturday
  | { kind: "weekly"; day: number };
export type HabitStatus = "done" | "late" | "missed" | "grace" | "pending";

export type Habit = {
  id: string; name: string; type: HabitType; inputType: InputType;
  target: number; frequency: Frequency; reminderTime: string | null;
  isArchived: boolean; createdAt: number;
};
export type HabitLog = {
  id: string; habitId: string; date: string; value: number;
  status: HabitStatus; source: "manual" | "auto"; meta: Record<string, any> | null;
};

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export const PRAYER_PREFIX = "prayer:";
export const QURAN_HABIT_ID = "quran:goal";
export const ADHKAR_IDS = { morning: "adhkar:morning", evening: "adhkar:evening" } as const;
export const prayerHabitId = (name: string) => `${PRAYER_PREFIX}${name}`;

export const iso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const midnight = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };

// ---- row <-> model ----
const rowToHabit = (r: HabitRow): Habit => ({
  ...r,
  type: r.type as HabitType,
  inputType: r.inputType as InputType,
  frequency: JSON.parse(r.frequency) as Frequency,
  isArchived: !!r.isArchived,
});
const rowToLog = (r: HabitLogRow): HabitLog => ({
  ...r,
  status: r.status as HabitStatus,
  source: r.source as HabitLog["source"],
  meta: r.meta ? JSON.parse(r.meta) : null,
});

export function isDueToday(habit: Habit, d = new Date()): boolean {
  const f = habit.frequency;
  if (f.kind === "daily") return true;
  if (f.kind === "weekdays") return f.days.includes(d.getDay());
  return f.day === d.getDay();
}

// The Quran goal varies by the reading plan, so its target is resolved live.
export function effectiveTarget(habit: Habit): number {
  return habit.id === QURAN_HABIT_ID ? dailyGoal() : habit.target;
}

export function isComplete(habit: Habit, log: HabitLog | null): boolean {
  if (!log) return false;
  if (log.status === "done" || log.status === "late" || log.status === "grace") return true;
  return log.value >= effectiveTarget(habit);
}

// ---- seed ----
export function seedHabits() {
  const now = Date.now();
  const add = (id: string, name: string, type: HabitType, inputType: InputType, target: number, frequency: Frequency) =>
    db.runSync(
      "INSERT OR IGNORE INTO habits (id, name, type, inputType, target, frequency, reminderTime, isArchived, createdAt) VALUES (?,?,?,?,?,?,?,?,?)",
      [id, name, type, inputType, target, JSON.stringify(frequency), null, 0, now]
    );
  const daily: Frequency = { kind: "daily" };
  for (const p of PRAYERS) add(prayerHabitId(p), p, "prayer", "checkbox", 1, daily);
  add(QURAN_HABIT_ID, "Quran reading", "quran", "counter", dailyGoal(), daily);
  add(ADHKAR_IDS.morning, "Morning adhkār", "adhkar", "counter", ADHKAR_SETS.morning.length, daily);
  add(ADHKAR_IDS.evening, "Evening adhkār", "adhkar", "counter", ADHKAR_SETS.evening.length, daily);
}

// ---- CRUD ----
export function listHabits(includeArchived = false): Habit[] {
  const rows = db.getAllSync<HabitRow>(
    `SELECT * FROM habits ${includeArchived ? "" : "WHERE isArchived = 0"} ORDER BY createdAt`
  );
  return rows.map(rowToHabit);
}
export function getHabit(id: string): Habit | null {
  const r = db.getFirstSync<HabitRow>("SELECT * FROM habits WHERE id = ?", [id]);
  return r ? rowToHabit(r) : null;
}
export function createHabit(input: {
  name: string; inputType: InputType; target: number; frequency: Frequency; reminderTime: string | null;
}): string {
  const id = `h_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  db.runSync(
    "INSERT INTO habits (id, name, type, inputType, target, frequency, reminderTime, isArchived, createdAt) VALUES (?,?,?,?,?,?,?,?,?)",
    [id, input.name, "custom", input.inputType, input.target, JSON.stringify(input.frequency), input.reminderTime, 0, Date.now()]
  );
  return id;
}
export function updateHabit(id: string, patch: Partial<Omit<Habit, "id" | "type" | "createdAt" | "frequency">> & { frequency?: Frequency }) {
  const h = getHabit(id);
  if (!h) return;
  const next = { ...h, ...patch };
  db.runSync(
    "UPDATE habits SET name = ?, inputType = ?, target = ?, frequency = ?, reminderTime = ?, isArchived = ? WHERE id = ?",
    [next.name, next.inputType, next.target, JSON.stringify(next.frequency), next.reminderTime, next.isArchived ? 1 : 0, id]
  );
}
export function setArchived(id: string, v: boolean) { db.runSync("UPDATE habits SET isArchived = ? WHERE id = ?", [v ? 1 : 0, id]); }
export function deleteHabit(id: string) {
  db.runSync("DELETE FROM habits WHERE id = ?", [id]);
  db.runSync("DELETE FROM habit_logs WHERE habitId = ?", [id]);
}

// ---- logs ----
export function getLog(habitId: string, date: string): HabitLog | null {
  const r = db.getFirstSync<HabitLogRow>("SELECT * FROM habit_logs WHERE habitId = ? AND date = ?", [habitId, date]);
  return r ? rowToLog(r) : null;
}
export function setLog(
  habitId: string,
  date: string,
  patch: Partial<{ value: number; status: HabitStatus; source: HabitLog["source"]; meta: Record<string, any> | null }>
) {
  const habit = getHabit(habitId);
  const existing = getLog(habitId, date);
  const value = patch.value ?? existing?.value ?? 0;
  let status: HabitStatus = patch.status ?? existing?.status ?? "pending";
  if (!patch.status) status = habit && value >= effectiveTarget(habit) && value > 0 ? "done" : "pending";
  const source = patch.source ?? existing?.source ?? "manual";
  const meta = patch.meta !== undefined ? patch.meta : existing?.meta ?? null;
  if (existing) {
    db.runSync("UPDATE habit_logs SET value = ?, status = ?, source = ?, meta = ? WHERE id = ?", [
      value, status, source, meta ? JSON.stringify(meta) : null, existing.id,
    ]);
  } else {
    db.runSync("INSERT INTO habit_logs (id, habitId, date, value, status, source, meta) VALUES (?,?,?,?,?,?,?)", [
      `l_${habitId}_${date}`, habitId, date, value, status, source, meta ? JSON.stringify(meta) : null,
    ]);
  }
}

// Checkbox habits (prayers, yes/no customs): tap toggles done <-> pending.
export function toggleHabit(habit: Habit, date = iso()) {
  const log = getLog(habit.id, date);
  if (log && isComplete(habit, log)) setLog(habit.id, date, { value: 0, status: "pending", source: "manual" });
  else setLog(habit.id, date, { value: 1, status: "done", source: "manual" });
}
export function markStatus(habitId: string, date: string, status: HabitStatus) {
  setLog(habitId, date, { value: status === "pending" ? 0 : 1, status, source: "manual" });
}
export function adjustCounter(habit: Habit, date: string, delta: number) {
  const log = getLog(habit.id, date);
  const value = Math.max(0, (log?.value ?? 0) + delta);
  setLog(habit.id, date, { value, meta: log?.meta ?? null });
}

// Per-day progress for display: { value, target, done, log }.
export function progress(habit: Habit, date = iso()) {
  const log = getLog(habit.id, date);
  const target = effectiveTarget(habit);
  return { log, value: log?.value ?? 0, target, done: isComplete(habit, log) };
}

// ---- Quran auto-progress ----
function appPagesToday() {
  const r = getKv(`read:${iso()}`);
  return r ? (JSON.parse(r) as number[]).length : 0;
}
export function syncQuran() {
  const date = iso();
  const existing = getLog(QURAN_HABIT_ID, date);
  const manual = (existing?.meta?.manual as number) ?? 0;
  setLog(QURAN_HABIT_ID, date, { value: appPagesToday() + manual, source: "auto", meta: { manual } });
}
export function addManualPages(n: number) {
  const date = iso();
  const existing = getLog(QURAN_HABIT_ID, date);
  const manual = Math.max(0, ((existing?.meta?.manual as number) ?? 0) + n);
  setLog(QURAN_HABIT_ID, date, { value: appPagesToday() + manual, source: "manual", meta: { manual } });
}

// ---- streaks ----
export function habitStats(habit: Habit): { streak: number; best: number } {
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    if (!isDueToday(habit, d)) continue;
    const ok = isComplete(habit, getLog(habit.id, iso(d)));
    if (ok) streak++;
    else if (i === 0) continue; // today isn't done yet — don't count it, don't break the run
    else break;
  }
  return { streak, best: bestStreak(habit) };
}
function bestStreak(habit: Habit): number {
  const start = new Date(habit.createdAt);
  const today = new Date();
  let best = 0, run = 0;
  for (let t = midnight(iso(start)); t <= midnight(iso(today)); t += 86400000) {
    const d = new Date(t);
    if (!isDueToday(habit, d)) continue;
    if (isComplete(habit, getLog(habit.id, iso(d)))) { run++; best = Math.max(best, run); }
    else if (iso(d) !== iso(today)) run = 0; // unfinished today doesn't break the run
  }
  return best;
}

// Consecutive days (up to today) where all five prayers were logged.
export function prayerStreak(): number {
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const date = iso(d);
    const ok = PRAYERS.every((p) => isComplete(getHabit(prayerHabitId(p))!, getLog(prayerHabitId(p), date)));
    if (ok) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

// ---- grace days (gentle streaks) ----
export function graceDaysUsedThisMonth(): number {
  const ym = iso().slice(0, 7);
  return db.getFirstSync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM habit_logs WHERE status = 'grace' AND substr(date,1,7) = ?", [ym]
  )?.n ?? 0;
}
export function useGraceDay(habit: Habit, date: string): boolean {
  const limit = useSettings.getState().habitGraceDays;
  if (graceDaysUsedThisMonth() >= limit) return false;
  setLog(habit.id, date, { value: effectiveTarget(habit), status: "grace", source: "manual" });
  return true;
}

// ---- summary for the Home card ----
export function todaySummary() {
  const date = iso();
  const prayersDone = PRAYERS.filter((p) => isComplete(getHabit(prayerHabitId(p))!, getLog(prayerHabitId(p), date))).length;
  const q = getHabit(QURAN_HABIT_ID);
  const pagesRead = q ? (getLog(q.id, date)?.value ?? 0) : appPagesToday();
  return { prayersDone, prayersTotal: PRAYERS.length, streak: prayerStreak(), pagesRead, pagesGoal: dailyGoal(), totalPages: TOTAL_PAGES };
}

// Month grid helper for the habit detail calendar: date -> status.
export function monthLogs(habitId: string, year: number, month0: number): Record<string, HabitLog> {
  const prefix = `${year}-${String(month0 + 1).padStart(2, "0")}`;
  const rows = db.getAllSync<HabitLogRow>("SELECT * FROM habit_logs WHERE habitId = ? AND substr(date,1,7) = ?", [habitId, prefix]);
  const out: Record<string, HabitLog> = {};
  for (const r of rows) out[r.date] = rowToLog(r);
  return out;
}
