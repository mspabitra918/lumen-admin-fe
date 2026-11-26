/** Thin client for lumen-backend's /api/admin routes. */

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"
).replace(/\/+$/, "");

const TOKEN_KEY = "lumen-admin:token";

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Fired when the backend rejects the token so the auth context can log out. */
export const UNAUTHORIZED_EVENT = "lumen-admin:unauthorized";

type Query = Record<string, string | number | boolean | undefined | null>;

export function buildUrl(path: string, query?: Query): string {
  const url = new URL(`${API_URL}/api/admin${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function raw(
  method: string,
  path: string,
  opts: { query?: Query; body?: unknown } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(`Cannot reach the API at ${API_URL}`, 0);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.error || data.message || message;
    } catch {
      /* non-JSON error */
    }
    // 401 = bad/expired token; 403 on a token-bearing request with a
    // "deactivated" message means the account was switched off.
    if (res.status === 401 || (res.status === 403 && /deactivated/i.test(message))) {
      if (path !== "/auth" || method !== "POST") {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }
    }
    throw new ApiError(message, res.status);
  }
  return res;
}

export const api = {
  get: async <T>(path: string, query?: Query) =>
    (await (await raw("GET", path, { query })).json()) as T,
  post: async <T>(path: string, body?: unknown) =>
    (await (await raw("POST", path, { body: body ?? {} })).json()) as T,
  patch: async <T>(path: string, body: unknown) =>
    (await (await raw("PATCH", path, { body })).json()) as T,
  put: async <T>(path: string, body?: unknown) =>
    (await (await raw("PUT", path, { body: body ?? {} })).json()) as T,
  delete: async <T>(path: string) => (await (await raw("DELETE", path)).json()) as T,
  /** Authenticated download (CSV export etc). */
  download: async (path: string, fallbackName: string) => {
    const res = await raw("GET", path);
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") ?? "";
    const match = /filename="?([^"]+)"?/.exec(disposition);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = match?.[1] ?? fallbackName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong";
}
