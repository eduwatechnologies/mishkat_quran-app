import Svg, { Path } from "react-native-svg";

// Simple vector crescent moon that opens to the right.
export function Crescent({
  size = 120,
  color = "#FFFFFF",
  opacity = 1,
}: {
  size?: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Path
        d="M50 6 A44 44 0 1 0 50 94 A51 51 0 0 1 50 6 Z"
        fill={color}
        fillOpacity={opacity}
      />
    </Svg>
  );
}
