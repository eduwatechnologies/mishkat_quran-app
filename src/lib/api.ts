// HTTP client for the Mosque Finder backend (see /server).
// The database credentials live only on the server; the app just calls it.
const baseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.74.59.90:4000" ).replace(/\/+$/, "");

export const isApiConfigured = Boolean(baseUrl);

export async function apiFetch<T>(
  path: string,
  init?: { method?: string; body?: unknown }
): Promise<T> {
  if (!baseUrl) throw new Error("The community database isn't configured yet.");
  const res = await fetch(baseUrl + path, {
    method: init?.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    body: init?.body != null ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // Non-JSON error body; keep the status message.
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
