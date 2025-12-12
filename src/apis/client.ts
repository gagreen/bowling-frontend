const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type RequestOptions<TBody> = {
  path: string;
  method?: HttpMethod;
  body?: TBody;
  headers?: Record<string, string>;
};

async function request<TResponse = unknown, TBody = unknown>({
  path,
  method = "GET",
  body,
  headers = {},
}: RequestOptions<TBody>): Promise<TResponse> {
  const url = `${API_BASE_URL}${path}`;
  const isJson = body !== undefined;

  const res = await fetch(url, {
    method,
    headers: {
      ...(isJson ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: isJson ? JSON.stringify(body) : undefined,
    credentials: "include", // 필요시 쿠키 기반 인증
  });

  if (!res.ok) {
    const message = await safeParseError(res);
    throw new Error(message || `Request failed: ${res.status} ${res.statusText}`);
  }

  if (res.status === 204) return undefined as TResponse;
  return (await res.json()) as TResponse;
}

async function safeParseError(res: Response): Promise<string | null> {
  try {
    const data = await res.json();
    if (typeof data === "object" && data && "message" in data) {
      return String((data as { message: unknown }).message);
    }
  } catch (err) {
    // ignore json parse error
  }
  return null;
}

export const httpClient = {
  get: <T>(path: string, headers?: Record<string, string>) =>
    request<T>({ path, method: "GET", headers }),
  post: <T, B = unknown>(path: string, body?: B, headers?: Record<string, string>) =>
    request<T, B>({ path, method: "POST", body, headers }),
  put: <T, B = unknown>(path: string, body?: B, headers?: Record<string, string>) =>
    request<T, B>({ path, method: "PUT", body, headers }),
  patch: <T, B = unknown>(path: string, body?: B, headers?: Record<string, string>) =>
    request<T, B>({ path, method: "PATCH", body, headers }),
  delete: <T>(path: string, headers?: Record<string, string>) =>
    request<T>({ path, method: "DELETE", headers }),
};

export type ApiResponse<T> = {
  data: T;
  message?: string;
};

