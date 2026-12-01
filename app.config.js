// Adds the custom adhan sound if a file exists at assets/sounds/adhan.(wav|mp3)
const fs = require("fs");

module.exports = ({ config }) => {
  const sound = ["./assets/sounds/adhan.wav", "./assets/sounds/adhan.mp3"].find((p) => fs.existsSync(p)) ?? null;
  const name = sound ? sound.split("/").pop() : null;
  return {
    ...config,
    plugins: [...(config.plugins ?? []), sound ? ["expo-notifications", { sounds: [sound] }] : "expo-notifications"],
    extra: { ...(config.extra ?? {}), adhanSound: name },
  };
};
