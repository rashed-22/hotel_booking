/**
 * Small browser helper for calling our JSON API from client components.
 * Never throws, so callers can always show a message.
 * @param {string} url
 * @param {{method?: string, body?: object}} [options]
 * @returns {Promise<{ok: true, data: object, error: null}|{ok: false, data: null, error: {code: string, message: string, fields: Object<string, string>}}>}
 *   on failure `error` follows the API error format (SRS 5.3)
 */
export async function fetchJson(url, { method = "GET", body } = {}) {
  try {
    const response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return { ok: true, data, error: null };
    return {
      ok: false,
      data: null,
      error: {
        code: data?.error?.code ?? "INTERNAL_ERROR",
        message: data?.error?.message ?? "Something went wrong. Please try again.",
        fields: data?.error?.fields ?? {},
      },
    };
  } catch {
    return {
      ok: false,
      data: null,
      error: {
        code: "NETWORK_ERROR",
        message: "Could not reach the server. Check your connection and try again.",
        fields: {},
      },
    };
  }
}
