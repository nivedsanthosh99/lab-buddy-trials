/**
 * The one place that talks to the Lab Buddy API.
 *
 * - Sends the session cookie (same origin only).
 * - Adds the CSRF token header to every request that changes something.
 * - Turns error answers into an ApiError with a readable message.
 */

const CSRF_COOKIE_NAME = "labbuddy_csrftoken";

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function readCookie(cookieName: string): string {
  const matchingCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${cookieName}=`));
  return matchingCookie ? decodeURIComponent(matchingCookie.split("=")[1] ?? "") : "";
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(`/api/${path.replace(/^\//, "")}`, window.location.origin);
  for (const [parameterName, parameterValue] of Object.entries(query ?? {})) {
    if (parameterValue !== undefined && parameterValue !== null && parameterValue !== "") {
      url.searchParams.set(parameterName, String(parameterValue));
    }
  }
  return url.toString();
}

async function send(path: string, options: RequestOptions = {}): Promise<Response> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  if (method !== "GET") {
    headers["X-CSRFToken"] = readCookie(CSRF_COOKIE_NAME);
  }

  const response = await fetch(buildUrl(path, options.query), {
    method,
    headers,
    body,
    credentials: "same-origin",
  });
  if (!response.ok) {
    throw await readError(response);
  }
  return response;
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const errorBody = await response.json();
    const error = errorBody?.error ?? {};
    return new ApiError(response.status, error.code ?? "error", error.message ?? "Something went wrong.", error.fields ?? {});
  } catch {
    return new ApiError(response.status, "error", "Something went wrong. Please try again.");
  }
}

export async function apiRequest<ResponseData>(path: string, options: RequestOptions = {}): Promise<ResponseData> {
  const response = await send(path, options);
  if (response.status === 204) {
    return undefined as ResponseData;
  }
  return response.json() as Promise<ResponseData>;
}

/** For PDFs and CSV files: returns the raw file instead of JSON. */
export async function apiDownload(path: string, options: RequestOptions = {}): Promise<Blob> {
  const response = await send(path, options);
  return response.blob();
}

export const api = {
  get: <ResponseData>(path: string, query?: RequestOptions["query"]) => apiRequest<ResponseData>(path, { query }),
  post: <ResponseData>(path: string, body?: unknown) => apiRequest<ResponseData>(path, { method: "POST", body: body ?? {} }),
  patch: <ResponseData>(path: string, body: unknown) => apiRequest<ResponseData>(path, { method: "PATCH", body }),
  delete: (path: string) => apiRequest<void>(path, { method: "DELETE" }),
};
