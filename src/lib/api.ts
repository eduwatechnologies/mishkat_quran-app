// HTTP client for the Mosque Finder backend (see /server).
// The database credentials live only on the server; the app just calls it.
// const baseUrl = "http://10.50.169.90:4000";
const baseUrl = "https://mishkatserver.vercel.app"

export const isApiConfigured = Boolean(baseUrl);

// Every request is capped so a dead LAN host or a slow mirror fails fast
// instead of hanging the UI indefinitely.
const DEFAULT_TIMEOUT_MS = 8000;

export async function apiFetch<T>(
  path: string,
  init?: { method?: string; body?: unknown; timeoutMs?: number }
): Promise<T> {
  if (!baseUrl) throw new Error("The community database isn't configured yet.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init?.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(baseUrl + path, {
      method: init?.method ?? "GET",
      headers: { "Content-Type": "application/json" },
      body: init?.body != null ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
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
  } finally {
    clearTimeout(timer);
  }
}
