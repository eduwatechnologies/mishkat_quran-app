import * as Location from "expo-location";

// Fallback when permission is denied (Abuja). Make this a user setting later.
export const DEFAULT_COORDS = { lat: 9.0765, lng: 7.3986 };

export async function getCoords(): Promise<{ lat: number; lng: number; granted: boolean }> {
  let granted = false;
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    granted = perm.granted;
    if (granted) {
      // A cached fix is instant; only fall back to a fresh one, capped so a
      // cold GPS start can't stall the screen indefinitely.
      const cached = await Location.getLastKnownPositionAsync();
      const fix =
        cached ??
        (await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
        ]));
      if (fix) return { lat: fix.coords.latitude, lng: fix.coords.longitude, granted };
    }
  } catch {}
  return { ...DEFAULT_COORDS, granted };
}
