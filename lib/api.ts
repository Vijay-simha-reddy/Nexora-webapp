export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: any,
  ) {
    super(message);
  }
}

export async function request(path: string, init: RequestInit = {}) {
  const json = init.body && !(init.body instanceof FormData);
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "x-csrf": "1", ...(json && { "content-type": "application/json" }), ...init.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? "The server could not be reached", body.details);
  }
  return res;
}

export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await request(path, { method, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
  return res.status === 204 || res.headers.get("content-length") === "0" ? (undefined as T) : res.json().catch(() => undefined as T);
}
