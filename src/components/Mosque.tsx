import Svg, { Path, Rect } from "react-native-svg";

export function Mosque({ width = 190, color = "#fff", opacity = 0.4 }: { width?: number; color?: string; opacity?: number }) {
  return (
    <Svg width={width} height={width / 2} viewBox="0 0 200 100" fill={color} fillOpacity={opacity}>
      <Path d="M70 100V60Q100 8 130 60V100z" />
      <Path d="M20 100V42L25 18L30 42V100zM170 100V42L175 18L180 42V100z" />
      <Path d="M38 100V76Q54 54 70 76V100zM130 76Q146 54 162 76V100z" />
      <Rect x="0" y="96" width="200" height="4" />
    </Svg>
  );
}
