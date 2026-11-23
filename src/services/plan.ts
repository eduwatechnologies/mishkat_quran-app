import { getKv, setKv } from "@/db";

export const TOTAL_PAGES = 604;
type Plan = { days: number; start: string };

const iso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const readJson = <T,>(key: string, fallback: T): T => { const r = getKv(key); return r ? (JSON.parse(r) as T) : fallback; };
const midnight = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };

export function getPlan(): Plan {
  const p = readJson<Plan | null>("plan", null);
  if (p) return p;
  const fresh = { days: 30, start: iso() };
  setKv("plan", JSON.stringify(fresh));
  return fresh;
}
export function setPlan(days: number) {
  setKv("plan", JSON.stringify({ days, start: iso() }));
  setKv("plan_read", "[]");
}
export const dailyGoal = (p = getPlan()) => Math.ceil(TOTAL_PAGES / p.days);

function union(key: string, pages: number[]) {
  const cur = readJson<number[]>(key, []);
  const set = new Set(cur);
  pages.forEach((p) => set.add(p));
  if (set.size !== cur.length) setKv(key, JSON.stringify([...set]));
}
// Called by the Reader with the pages currently on screen.
export function recordPages(pages: number[]) {
  const valid = pages.filter((p) => p >= 1 && p <= TOTAL_PAGES);
  if (!valid.length) return;
  union(`read:${iso()}`, valid);
  union("plan_read", valid);
}

export function planStats() {
  const plan = getPlan();
  const goal = dailyGoal(plan);
  const today = readJson<number[]>(`read:${iso()}`, []).length;
  const total = readJson<number[]>("plan_read", []).length;
  const day = Math.min(plan.days, Math.max(1, Math.floor((midnight(iso()) - midnight(plan.start)) / 86400000) + 1));
  let streak = 0;
  for (let i = today >= goal ? 0 : 1; i < 400; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    if (readJson<number[]>(`read:${iso(d)}`, []).length >= goal) streak++; else break;
  }
  return { plan, goal, today, total, day, streak, finished: total >= TOTAL_PAGES };
}
