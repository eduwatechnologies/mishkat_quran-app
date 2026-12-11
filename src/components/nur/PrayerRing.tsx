import type { ReactNode } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import { NUR } from "./theme";

const CX = 130;
const CY = 120;
const R = 92;

function polar(deg: number, radius = R) {
  const a = (deg * Math.PI) / 180;
  return { x: CX + Math.cos(a) * radius, y: CY + Math.sin(a) * radius };
}

function Sun({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  const rays = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  return (
    <G>
      <Circle cx={cx} cy={cy} r={6.5} fill={color} />
      {rays.map((a, i) => (
        <Line
          key={i}
          x1={cx + Math.cos(a) * 10}
          y1={cy + Math.sin(a) * 10}
          x2={cx + Math.cos(a) * 14}
          y2={cy + Math.sin(a) * 14}
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ))}
    </G>
  );
}

function Sunset({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <G>
      <Path d={`M${cx - 9} ${cy + 3} a9 9 0 0 1 18 0z`} fill={color} />
      <Line
        x1={cx - 13}
        y1={cy + 3}
        x2={cx + 13}
        y2={cy + 3}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </G>
  );
}

function Moon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return <Path d={`M${cx + 4} ${cy - 9} a9 9 0 1 0 0 18 a9.85 9.85 0 0 1 0 -18z`} fill={color} />;
}

function Node({ cx, cy, children }: { cx: number; cy: number; children: ReactNode }) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={21} fill={NUR.white} />
      <Circle cx={cx} cy={cy} r={21} fill="none" stroke={NUR.chipLine} strokeWidth={1.5} />
      {children}
    </G>
  );
}

// Onboarding illustration: a circular flow of prayer/daytime moments around
// a minimal mosque silhouette. Fully vector, scales with the `width` prop.
export function PrayerRing({ width = 260 }: { width?: number }) {
  const morning = polar(225);
  const afternoon = polar(315);
  const sunset = polar(45);
  const night = polar(135);

  const arc = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    `M${from.x} ${from.y} A${R} ${R} 0 0 1 ${to.x} ${to.y}`;

  return (
    <Svg width={width} height={(width * 245) / 260} viewBox="0 0 260 245" fill="none">
      <Defs>
        <SvgLinearGradient id="flow" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={NUR.sunYellow} />
          <Stop offset="0.5" stopColor={NUR.sunOrange} />
          <Stop offset="1" stopColor={NUR.emerald} />
        </SvgLinearGradient>
      </Defs>

      {/* base rings */}
      <Circle cx={CX} cy={CY} r={R} stroke={NUR.ringLine} strokeWidth={1.5} fill="none" />
      <Circle
        cx={CX}
        cy={CY}
        r={78}
        stroke={NUR.chipLine}
        strokeWidth={1.5}
        strokeDasharray="2 8"
        fill="none"
      />

      {/* dotted flow around the ring */}
      <G stroke="url(#flow)" strokeWidth={3} strokeLinecap="round" strokeDasharray="0.5 9">
        <Path d={arc(morning, afternoon)} />
        <Path d={arc(afternoon, sunset)} />
        <Path d={arc(sunset, night)} />
        <Path d={arc(night, morning)} />
      </G>

      {/* sunrise / afternoon / sunset / night */}
      <Node cx={morning.x} cy={morning.y}>
        <Sun cx={morning.x} cy={morning.y} color={NUR.sunYellow} />
      </Node>
      <Node cx={afternoon.x} cy={afternoon.y}>
        <Sun cx={afternoon.x} cy={afternoon.y} color={NUR.sunOrange} />
      </Node>
      <Node cx={sunset.x} cy={sunset.y}>
        <Sunset cx={sunset.x} cy={sunset.y} color="#FF7A3C" />
      </Node>
      <Node cx={night.x} cy={night.y}>
        <Moon cx={night.x} cy={night.y} color={NUR.emerald} />
      </Node>

      {/* mosque silhouette */}
      <Ellipse cx={130} cy={235} rx={72} ry={6} fill={NUR.dark} opacity={0.08} />
      <G fill={NUR.dark} opacity={0.92}>
        <Path d="M90 232v-34l5-16 5 16v34z" />
        <Path d="M160 232v-34l5-16 5 16v34z" />
        <Path d="M100 232v-42h60v42z" />
        <Path d="M104 190c0-16 12-22 26-38 14 16 26 22 26 38z" />
      </G>
      <Path d="M130 150a7 7 0 1 0 0 14 7.7 7.7 0 0 1 0-14z" fill={NUR.dark} opacity={0.92} />
      <Path d="M122 232v-14c0-5 3.5-8 8-8s8 3 8 8v14z" fill={NUR.lightMint} />
    </Svg>
  );
}
