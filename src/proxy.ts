import { NextResponse, type NextRequest } from "next/server";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** The extension may only pair and send events; both check the pairing code. */
const EXTENSION_PATHS = [/^\/api\/recordings\/pair$/, /^\/api\/recordings\/[^/]+\/events$/];

const RUNNER_PATHS = /^\/(portal(\/|$)|_next\/|api\/health$|favicon|icon)/;
const OPEN_PATHS = /^\/api\/health$/;

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * One gate for every request:
 *  - the Host must be loopback (stops LAN access and DNS rebinding);
 *  - a browser write must come from this app's own origin;
 *  - a non-browser write (curl, MCP clients, scripts) needs DONEONCE_TOKEN.
 */
export function proxy(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  if (!LOOPBACK.has(host.replace(/:\d+$/, ""))) return refuse(403, "DoneOnce only answers on localhost.");

  const { pathname } = req.nextUrl;
  // The automation browser may use the sample portal and nothing else of ours.
  if (req.headers.has("x-doneonce-runner") && !RUNNER_PATHS.test(pathname)) {
    return refuse(403, "A workflow cannot control DoneOnce itself.");
  }
  // The desktop app: nothing is readable or writable without its own token, so
  // other accounts and programs on this computer cannot use your data.
  const token = process.env.DONEONCE_TOKEN;
  const authorised = Boolean(token) && req.headers.get("authorization") === `Bearer ${token}`;
  const origin = req.headers.get("origin");
  if (origin?.startsWith("chrome-extension://") && EXTENSION_PATHS.some((p) => p.test(pathname))) {
    return NextResponse.next();
  }
  if (process.env.DONEONCE_STRICT && !authorised && !OPEN_PATHS.test(pathname)) {
    return refuse(401, "Open DoneOnce from its app window, or send its access token.");
  }
  if (origin && origin !== `http://${host}`) return refuse(403, "Cross-origin requests are not accepted.");
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || origin) return NextResponse.next();

  if (authorised) return NextResponse.next();
  return refuse(401, "Send 'Authorization: Bearer <DONEONCE_TOKEN>' for requests made outside the app.");
}
