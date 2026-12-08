# Quran App (Expo SDK 54 + NativeWind)

## Run it
```bash
npm install
npx expo install --fix     # aligns every package to the exact SDK 54 versions
npx expo start -c          # scan the QR code with Expo Go
```
First launch downloads the Quran text once (needs internet), then everything reads from the local database.

## Structure
- `app/` screens (expo-router): `(tabs)/` Home, Quran, Salah, Tasbih + `surah/[id]` reader
- `src/api/` Islamic Network clients: AlQuran (text + audio) and AlAdhan (prayer times, Hijri date, Qibla)
- `src/db/` SQLite schema and helpers
- `src/services/syncQuran.ts` one-time download of Arabic + English text
- `src/hooks/usePrayerTimes.ts` location, prayer times, next prayer and countdown

## Islamic Network APIs used
- **AlQuran Cloud**: Quran text and translation (downloaded once), verse-by-verse audio and the reciter list
- **AlAdhan**: prayer times, Hijri date, Qibla bearing, 99 Names of Allah
- **Pray API** (early access): today's devotion, prayers and recitations
- **Events API** (early access): what happened on this Hijri day

## Features
Reading (surah/juz, bookmarks, search, translation picker, text size), audio (streaming, offline downloads, background playback with
lock-screen controls), reading plan with daily goal and streak, prayer times, Hijri date, Qibla compass, prayer notifications, reminders
(daily reading, Friday Al-Kahf, ayah of the day), today's devotion, Islamic history, 99 Names, tasbih, settings.

## Notes
- **Background audio / lock screen:** needs a development build (`npx expo run:android` or `run:ios`); Expo Go does not support it fully.
  Recitation advances ayah by ayah from JS, so there can be a brief gap between ayahs when the screen is off.
- **Notifications:** prayer times and ayah-of-the-day are scheduled for the next 7 days each time the app opens; the reading and Friday
  reminders repeat on their own. Android may delay inexact alarms in battery saver/Doze.
- **Custom adhan:** put a clip (<30 s) at `assets/sounds/adhan.wav` and rebuild. See `assets/sounds/README.txt`.
- **Android widget ("Next Prayer"):** uses `react-native-android-widget`. Needs a development build (`npx expo run:android`). Add it from
  Settings > Reliable reminders and widget, or long-press the home screen > Widgets. It redraws about every 30 minutes (Android's minimum), so the
  highlighted prayer can lag a little. It shows saved times for the next 3 to 4 days, so open the app now and then. iOS widget is not included.
- **Exact alarms / battery:** the app declares `SCHEDULE_EXACT_ALARM`. On Android 14+ the user must allow it (Settings > Reliable reminders). Google Play
  reviews this permission; if you publish, be ready to explain it is for prayer-time reminders.
- **App id:** `com.sodiqabdulazeez.mishkatquran` (`app.json` android.package and ios.bundleIdentifier). This is permanent once published to the Play Store.

## Next steps
1. iOS widget (WidgetKit)
2. Replace `[NAME]` in the dedication line (Home and Settings)
# mishkat_quran-app
# mishkat_quran-app
