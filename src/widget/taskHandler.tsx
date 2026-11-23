import React from "react";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { getKv, initDb } from "@/db";
import { NextPrayerWidget } from "./NextPrayerWidget";
import { TimesByDate, computeWidgetData } from "./logic";

function load() {
  try {
    initDb();
    const raw = getKv("widget:times");
    return raw ? computeWidgetData(JSON.parse(raw) as TimesByDate) : null;
  } catch {
    return null;
  }
}

// Runs headless when Android asks the widget to draw (added, resized, or the 30-minute refresh).
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case "WIDGET_ADDED":
    case "WIDGET_UPDATE":
    case "WIDGET_RESIZED":
      props.renderWidget(<NextPrayerWidget data={load()} />);
      break;
    default:
      break;
  }
}
