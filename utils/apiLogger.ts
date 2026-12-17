import {
  test,
  type APIRequestContext,
  type APIResponse,
  type TestInfo,
} from "@playwright/test";

const LOGGED_METHODS = new Set([
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "head",
  "fetch",
]);
const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "proxy-authorization",
]);
const MAX_BODY_CHARS = 100_000;

type CallOptions = {
  method?: string;
  headers?: Record<string, string>;
  params?: unknown;
  data?: unknown;
  form?: unknown;
  multipart?: unknown;
};

function redact(headers: Record<string, string> = {}) {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [
      name,
      SENSITIVE_HEADERS.has(name.toLowerCase()) ? "***" : value,
    ]),
  );
}

function describeBody(data: unknown) {
  if (data === undefined) return undefined;
  if (Buffer.isBuffer(data)) return `<binary ${data.length} bytes>`;
  return data;
}

function truncate(text: string) {
  return text.length > MAX_BODY_CHARS
    ? `${text.slice(0, MAX_BODY_CHARS)}\n... truncated (${text.length} chars)`
    : text;
}

async function readBody(response: APIResponse) {
  try {
    const text = await response.text();
    try {
      return truncate(JSON.stringify(JSON.parse(text), null, 2));
    } catch {
      return truncate(text);
    }
  } catch {
    return "<body unavailable>";
  }
}

/**
 * Wraps an APIRequestContext so every call becomes a test step with the request
 * and the response attached (shown in the Allure report). Sensitive headers
 * are masked. The wrapped object is used exactly like the original.
 */
export function withApiLogging(
  request: APIRequestContext,
  testInfo: TestInfo,
): APIRequestContext {
  return new Proxy(request, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (typeof value !== "function") return value;
      if (typeof prop !== "string" || !LOGGED_METHODS.has(prop)) {
        return value.bind(target);
      }

      return (url: string, options: CallOptions = {}) => {
        const method = (prop === "fetch" ? (options.method ?? "GET") : prop)
          .toString()
          .toUpperCase();

        return test.step(`${method} ${url}`, async () => {
          await testInfo.attach("Request", {
            contentType: "application/json",
            body: JSON.stringify(
              {
                method,
                url,
                headers: redact(options.headers),
                params: options.params,
                body: describeBody(
                  options.data ?? options.form ?? options.multipart,
                ),
              },
              null,
              2,
            ),
          });

          const response: APIResponse = await value.call(target, url, options);

          await testInfo.attach("Response", {
            contentType: "application/json",
            body: JSON.stringify(
              {
                url: response.url(),
                status: response.status(),
                statusText: response.statusText(),
                headers: redact(response.headers()),
                body: await readBody(response),
              },
              null,
              2,
            ),
          });

          return response;
        });
      };
    },
  });
}
