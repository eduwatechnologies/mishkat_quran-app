// Palette + gradient for the Mishkat splash & onboarding flow.
export const NUR = {
  primary: "#21E88B",
  emerald: "#008F5A",
  dark: "#063C2D",
  lightMint: "#E9FFF3",
  white: "#FFFFFF",
  text: "#14251F",
  secondary: "#75877E",
  ringLine: "#CFEBDD",
  chipLine: "#E3F3EA",
  sunYellow: "#FFC24B",
  sunOrange: "#FF9F45",
} as const;

// Splash background: bright mint at the top easing into deep emerald.
export const SPLASH_GRADIENT = ["#3FEF9F", "#13B473", "#008F5A"] as const;
export const SPLASH_LOCATIONS = [0, 0.52, 1] as const;
