/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#0B3B27",
        muted: "#4F6B5D",
        brand: "#0F7A49",
        deep: "#17885A",
        mint: "#EAFAF1",
        tint: "#D3F2E1",
        line: "#D3EBDD",
      },
      fontFamily: {
        amiri: ["Amiri_400Regular"],
        "amiri-bold": ["Amiri_700Bold"],
      },
    },
  },
  plugins: [],
};
