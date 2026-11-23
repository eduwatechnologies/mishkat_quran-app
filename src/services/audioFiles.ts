import * as FS from "expo-file-system/legacy";
import { getKv } from "@/db";

export const surahDir = (reciter: string, surah: number) => `${FS.documentDirectory}audio/${reciter}/${surah}/`;
export const localUri = (reciter: string, surah: number, ayah: number) => `${surahDir(reciter, surah)}${ayah}.mp3`;
export const isDownloaded = (reciter: string, surah: number) => getKv(`dl:${reciter}:${surah}`) === "1";
export const audioRoot = `${FS.documentDirectory}audio/`;
