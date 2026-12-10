import { useEffect, useState } from "react";
import { Pressable, Text, Vibration, View } from "react-native";
import { router } from "expo-router";
import * as Location from "expo-location";
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from "react-native-svg";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/components/Screen";
import { getQibla } from "@/api/aladhan";
import { getCoords } from "@/services/location";

const SIZE = 290, C = SIZE / 2, R = 125;
const norm = (d: number) => ((d % 360) + 360) % 360;
const delta = (to: number, from: number) => ((to - from + 540) % 360) - 180; // shortest signed angle

export default function Qibla() {
  const [bearing, setBearing] = useState<number | null>(null);
  const [heading, setHeading] = useState(0);
  const [live, setLive] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let off = false;
    let sub: Location.LocationSubscription | undefined;
    (async () => {
      const { lat, lng, granted } = await getCoords();
      try { const b = await getQibla(lat, lng); if (!off) setBearing(b); }
      catch { if (!off) setErr("Couldn't get the Qibla direction. Check your internet."); }
      if (!granted) { setLive(false); return; }
      sub = await Location.watchHeadingAsync((h) => {
        const raw = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setHeading((prev) => norm(prev + delta(raw, prev) * 0.3)); // smooth the needle
      });
    })();
    return () => { off = true; sub?.remove(); };
  }, []);

  const diff = bearing == null ? null : delta(bearing, heading);
  const aligned = diff != null && live && Math.abs(diff) <= 3;
  useEffect(() => { if (aligned) Vibration.vibrate(30); }, [aligned]);

  const mx = bearing == null ? C : C + R * Math.sin((bearing * Math.PI) / 180);
  const my = bearing == null ? C : C - R * Math.cos((bearing * Math.PI) / 180);

  return (
    <Screen bottom mini={false}>
      <View className="flex-row items-center px-3 pt-1">
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={26} color="#0B3B27" />
        </Pressable>
        <Text className="flex-1 text-center text-ink text-[17px] font-bold">Qibla</Text>
        <View className="w-11" />
      </View>

      <View className="flex-1 items-center justify-center">
        <View style={{ width: SIZE, height: SIZE }}>
          <View style={{ width: SIZE, height: SIZE, transform: [{ rotate: `${live ? -heading : 0}deg` }] }}>
            <Svg width={SIZE} height={SIZE}>
              <Circle cx={C} cy={C} r={R} fill="rgba(255,255,255,0.7)" stroke={aligned ? "#17885A" : "#D3EBDD"} strokeWidth={aligned ? 5 : 3} />
              {[["N", 0], ["E", 90], ["S", 180], ["W", 270]].map(([l, a]) => {
                const x = C + (R - 22) * Math.sin(((a as number) * Math.PI) / 180);
                const y = C - (R - 22) * Math.cos(((a as number) * Math.PI) / 180) + 5;
                return <SvgText key={l as string} x={x} y={y} fontSize={15} fontWeight="700" fill={l === "N" ? "#B5504F" : "#0B3B27"} textAnchor="middle">{l as string}</SvgText>;
              })}
              {bearing != null && (
                <G>
                  <Line x1={C} y1={C} x2={mx} y2={my} stroke="#17885A" strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" />
                  <Rect x={mx - 12} y={my - 12} width={24} height={24} rx={4} fill="#0B3B27" />
                  <Rect x={mx - 12} y={my - 5} width={24} height={4} fill="#D9B25E" />
                </G>
              )}
            </Svg>
          </View>
          <Svg width={SIZE} height={SIZE} style={{ position: "absolute" }}>
            <Polygon points={`${C - 9},8 ${C + 9},8 ${C},-6`} fill={aligned ? "#17885A" : "#0B3B27"} />
          </Svg>
        </View>

        <Text className="text-ink text-3xl font-bold mt-6">{bearing == null ? "--" : `${Math.round(bearing)}°`}</Text>
        <Text className="text-muted text-sm mt-1">Direction of the Kaaba from true north</Text>
        <View className="mt-5 rounded-full bg-white/75 border border-line px-5 py-3">
          <Text className={`text-sm font-semibold ${aligned ? "text-brand" : "text-ink"}`}>
            {err ?? (!live ? "Allow location to turn on the live compass"
              : diff == null ? "Finding Qibla…"
              : aligned ? "You are facing the Qibla"
              : `Rotate the phone ${Math.abs(Math.round(diff))}° to the ${diff > 0 ? "right" : "left"}`)}
          </Text>
        </View>
        <Text className="text-muted text-xs mt-3 px-10 text-center">Hold the phone flat and away from metal for the best accuracy.</Text>
      </View>
    </Screen>
  );
}
