// Adds the custom adhan sound ONLY if you drop a file at assets/sounds/adhan.wav
const fs = require("fs");

module.exports = ({ config }) => {
  const sound = "./assets/sounds/adhan.wav";
  const hasAdhan = fs.existsSync(sound);
  return {
    ...config,
    plugins: [...(config.plugins ?? []), hasAdhan ? ["expo-notifications", { sounds: [sound] }] : "expo-notifications"],
    extra: { ...(config.extra ?? {}), adhanSound: hasAdhan ? "adhan.wav" : null },
  };
};
