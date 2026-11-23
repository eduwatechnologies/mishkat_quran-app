import * as Location from "expo-location";

// Fallback when permission is denied (Abuja). Make this a user setting later.
export const DEFAULT_COORDS = { lat: 9.0765, lng: 7.3986 };

export async function getCoords(): Promise<{ lat: number; lng: number; granted: boolean }> {
  let granted = false;
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    granted = perm.granted;
    if (granted) {
      const p = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({}));
      return { lat: p.coords.latitude, lng: p.coords.longitude, granted };
    }
  } catch {}
  return { ...DEFAULT_COORDS, granted };
}
