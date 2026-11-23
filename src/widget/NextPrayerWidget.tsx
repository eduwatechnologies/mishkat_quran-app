import React from "react";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import type { WidgetData } from "./logic";

const INK = "#08301F";
const GRADIENT = { from: "#6BE8A4", to: "#34D07F", orientation: "TL_BR" } as const;

export function NextPrayerWidget({ data }: { data: WidgetData | null }) {
  if (!data) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ height: "match_parent", width: "match_parent", borderRadius: 24, padding: 16, justifyContent: "center", alignItems: "center", backgroundGradient: GRADIENT }}>
        <TextWidget text="Open the app to load prayer times" style={{ fontSize: 14, fontWeight: "600", color: INK }} />
      </FlexWidget>
    );
  }
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ height: "match_parent", width: "match_parent", borderRadius: 24, padding: 14, flexDirection: "column", justifyContent: "space-between", backgroundGradient: GRADIENT }}>
      <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <TextWidget text={`NEXT PRAYER · ${data.next.toUpperCase()}`} style={{ fontSize: 11, fontWeight: "bold", color: INK }} />
        <TextWidget text={data.inText} style={{ fontSize: 12, fontWeight: "600", color: INK }} />
      </FlexWidget>

      <TextWidget text={data.nextTime} style={{ fontSize: 40, fontWeight: "bold", color: INK }} />

      <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-around" }}>
        {data.rows.map((r) => (
          <FlexWidget
            key={r.name}
            style={{ flexDirection: "column", alignItems: "center", paddingVertical: 4, paddingHorizontal: 6, borderRadius: 12, ...(r.next ? { backgroundColor: "#FFFFFF" } : {}) }}
          >
            <TextWidget text={r.name} style={{ fontSize: 10, fontWeight: r.next ? "bold" : "normal", color: r.done ? "#2E7D5B" : INK }} />
            <TextWidget text={r.time} style={{ fontSize: 11, fontWeight: "bold", color: r.done ? "#2E7D5B" : INK }} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}
