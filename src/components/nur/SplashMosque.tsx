import Svg, { Circle, G, Path, Rect } from "react-native-svg";

// Custom-drawn mosque skyline for the splash screen: domes, minarets,
// clouds and a small crescent, all in white so it blends into the gradient.
export function SplashMosque({
  width = 360,
  opacity = 1,
}: {
  width?: number;
  opacity?: number;
}) {
  return (
    <Svg
      width={width}
      height={(width * 200) / 400}
      viewBox="0 0 400 200"
      fill="none"
      opacity={opacity}
    >
      {/* soft glow behind the skyline */}
      <Circle cx={200} cy={196} r={150} fill="#FFFFFF" opacity={0.07} />

      {/* distant clouds */}
      <G fill="#FFFFFF" opacity={0.22}>
        <Path d="M60 74c-10 0-18-7-18-16 0-8 7-15 15-15 4-10 14-17 25-17 13 0 23 8 26 20 9 1 16 8 16 16 0 7-7 12-15 12z" />
        <Path d="M322 54c-8 0-14-5-14-12 0-6 5-11 11-11 3-8 11-13 20-13 10 0 18 6 20 15 7 1 12 6 12 13 0 5-5 8-12 8z" />
      </G>

      {/* side buildings */}
      <G fill="#FFFFFF" opacity={0.5}>
        <Path d="M98 200v-48h58v48z" />
        <Path d="M98 152c0-17 11-24 29-42 18 18 29 25 29 42z" />
        <Rect x={119} y={166} width={16} height={34} rx={8} fill="#008F5A" opacity={0.3} />
      </G>
      <G fill="#FFFFFF" opacity={0.5}>
        <Path d="M244 200v-48h58v48z" />
        <Path d="M244 152c0-17 11-24 29-42 18 18 29 25 29 42z" />
        <Rect x={265} y={166} width={16} height={34} rx={8} fill="#008F5A" opacity={0.3} />
      </G>

      {/* minarets */}
      <G fill="#FFFFFF" opacity={0.72}>
        <Path d="M124 200v-90l8-26 8 26v90z" />
        <Circle cx={132} cy={76} r={7} />
        <Path d="M260 200v-90l8-26 8 26v90z" />
        <Circle cx={268} cy={76} r={7} />
      </G>

      {/* main mosque */}
      <G fill="#FFFFFF">
        <Path d="M158 200v-84h84v84z" />
        <Path d="M158 118c0-24 14-32 42-58 28 26 42 34 42 58z" />
        <Rect x={178} y={132} width={10} height={22} rx={5} fill="#008F5A" opacity={0.22} />
        <Rect x={212} y={132} width={10} height={22} rx={5} fill="#008F5A" opacity={0.22} />
      </G>

      {/* main entrance */}
      <Path d="M186 200v-26c0-8 6-14 14-14s14 6 14 14v26z" fill="#063C2D" opacity={0.22} />

      {/* finial crescent above the dome */}
      <Path d="M206 22a13 13 0 1 0 0 26 14.32 14.32 0 0 1 0-26z" fill="#FFFFFF" />
    </Svg>
  );
}
