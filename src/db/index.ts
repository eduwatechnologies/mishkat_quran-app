import * as SQLite from "expo-sqlite";

export const db = SQLite.openDatabaseSync("quran.db");

export type SurahRow = {
  number: number; name: string; englishName: string;
  englishNameTranslation: string; ayahCount: number; revelationType: string;
};
export type AyahRow = {
  surah: number; ayah: number; juz: number; page: number; arabic: string; translation: string;
};

// Habits module. `frequency` and `meta` hold JSON (see src/services/habits.ts).
export type HabitRow = {
  id: string; name: string; type: string; inputType: string;
  target: number; frequency: string; reminderTime: string | null;
  isArchived: number; createdAt: number;
};
export type HabitLogRow = {
  id: string; habitId: string; date: string; value: number;
  status: string; source: string; meta: string | null;
};

export function initDb() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS surahs (
      number INTEGER PRIMARY KEY, name TEXT, englishName TEXT,
      englishNameTranslation TEXT, ayahCount INTEGER, revelationType TEXT
    );
    CREATE TABLE IF NOT EXISTS ayahs (
      surah INTEGER, ayah INTEGER, juz INTEGER, page INTEGER,
      arabic TEXT, translation TEXT, PRIMARY KEY (surah, ayah)
    );
    CREATE TABLE IF NOT EXISTS bookmarks (
      surah INTEGER, ayah INTEGER, createdAt INTEGER, PRIMARY KEY (surah, ayah)
    );
    CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY, name TEXT, type TEXT, inputType TEXT,
      target INTEGER DEFAULT 1, frequency TEXT, reminderTime TEXT,
      isArchived INTEGER DEFAULT 0, createdAt INTEGER
    );
    CREATE TABLE IF NOT EXISTS habit_logs (
      id TEXT PRIMARY KEY, habitId TEXT, date TEXT, value INTEGER DEFAULT 0,
      status TEXT, source TEXT, meta TEXT, UNIQUE(habitId, date)
    );
  `);
}

export function getKv(key: string): string | null {
  return db.getFirstSync<{ value: string }>("SELECT value FROM kv WHERE key = ?", [key])?.value ?? null;
}
export function setKv(key: string, value: string) {
  db.runSync("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", [key, value]);
}
