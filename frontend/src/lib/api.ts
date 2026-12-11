const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5080").replace(/\/$/, "");

export function getApiBaseUrl(): string {
  return API_BASE;
}

export function resolveAssetUrl(url?: string | null): string {
  if (!url) return "/images/brand/brand-book.jpg";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${API_BASE}${url}`;
  return url;
}

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("maatiro_session_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("maatiro_session_id", id);
  }
  return id;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("maatiro_jwt");
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string>),
  };

  if (!(rest.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (typeof window !== "undefined") {
    const sessionId = getOrCreateSessionId();
    if (sessionId) headers["X-Session-Id"] = sessionId;
    if (!skipAuth) {
      const token = getStoredToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
    cache: "no-store",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg =
      (typeof data === "object" && data !== null && "error" in data && String((data as { error: string }).error)) ||
      (typeof data === "object" && data !== null && "title" in data && String((data as { title: string }).title)) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as T;
}
