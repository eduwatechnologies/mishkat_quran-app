import { ReactNode } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { MiniPlayer } from "./MiniPlayer";

type Props = { children: ReactNode; bottom?: boolean; mini?: boolean };

export function Screen({ children, bottom = false, mini = true }: Props) {
  return (
    <LinearGradient colors={["#C9F2DB", "#EAFAF1", "#F6FDF9"]} locations={[0, 0.36, 1]} style={{ flex: 1 }}>
      <SafeAreaView edges={bottom ? ["top", "bottom"] : ["top"]} style={{ flex: 1 }}>
        {children}
        {mini && <MiniPlayer />}
      </SafeAreaView>
    </LinearGradient>
  );
}
