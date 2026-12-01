import { ReactNode } from "react";
import { Text } from "react-native";

// Soft brand-green pill behind the word currently being recited.
export const WORD_HIGHLIGHT = "#CDEEDA";

export const splitWords = (text: string) => (text.trim() ? text.trim().split(/\s+/) : []);

// Recitation doesn't space words evenly, so we approximate: spread the ayah's audio
// duration across its words. Enough for a follow-along highlight; exact timing would
// need word-level timestamps the current audio source doesn't provide.
export function highlightIndex(position: number, duration: number, words: number) {
  if (words <= 0 || duration <= 0) return -1;
  return Math.min(words - 1, Math.max(0, Math.floor((position / duration) * words)));
}

export function AyahWords({ text, highlight = -1 }: { text: string; highlight?: number }) {
  const words = splitWords(text);
  const nodes: ReactNode[] = [];
  words.forEach((w, i) => {
    nodes.push(
      <Text key={`w${i}`} style={i === highlight ? { backgroundColor: WORD_HIGHLIGHT } : undefined}>
        {w}
      </Text>
    );
    if (i < words.length - 1) nodes.push(" ");
  });
  return <>{nodes}</>;
}
