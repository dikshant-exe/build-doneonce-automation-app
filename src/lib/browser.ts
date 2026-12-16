import { chromium, type BrowserContext, type LaunchOptions } from "playwright";
import { dataDir } from "@/lib/paths";
import { lockProfileWhenClosed, unlockProfile } from "@/lib/profile-vault";

/** Prefer the Chrome or Edge already installed; fall back to Playwright's Chromium. */
const CHANNELS = process.env.DONEONCE_BROWSER ? [process.env.DONEONCE_BROWSER] : ["chrome", "msedge", "chromium"];
const headless = () => process.env.DONEONCE_HEADLESS === "1";
const args = ["--disable-dev-shm-usage", ...(process.getuid?.() === 0 ? ["--no-sandbox"] : [])];

async function firstAvailable<T>(launch: (channel: LaunchOptions["channel"]) => Promise<T>): Promise<T> {
  let last: unknown;
  for (const channel of CHANNELS) {
    try {
      return await launch(channel === "chromium" ? undefined : channel);
    } catch (err) {
      last = err;
      if (!/not found|doesn't exist|is not installed/i.test(String(err))) break;
    }
  }
  throw new Error(`Could not open a browser. Install Google Chrome or Microsoft Edge. (${String(last).split("\n")[0]})`);
}

/**
 * Mark requests from an automation browser to this computer. The server only lets
 * them reach the sample portal (src/proxy.ts), so a workflow or a website can
 * never drive Dohoro itself, for example to approve its own actions.
 */
export async function fence(context: BrowserContext) {
  await context.route(
    (url) => LOCAL_HOST.test(url.hostname),
    async (route) => {
      const headers: Record<string, string> = { ...route.request().headers(), "x-doneonce-runner": "1" };
      const token = process.env.DONEONCE_TOKEN;
      if (process.env.DONEONCE_STRICT && token && new URL(route.request().url()).host === `127.0.0.1:${process.env.PORT}`) {
        headers.authorization = `Bearer ${token}`;
      }
      await route.continue({ headers });
    },
  );
}

/** A clean, invisible browser for the built-in sample portal. */
export const launchClean = () => firstAvailable((channel) => chromium.launch({ channel, headless: true, args }));

// The saved profile (your sign-ins) can only be open once at a time.
const state = globalThis as typeof globalThis & { __donceProfile?: { owner: string; context: BrowserContext } | null; __donceLocking?: Promise<unknown> };

export const profileOwner = () => state.__donceProfile?.owner ?? null;

export async function openProfile(owner: string): Promise<BrowserContext> {
  if (state.__donceProfile) {
    throw new Error(`The Dohoro browser is already in use (${state.__donceProfile.owner}). Close it or wait for it to finish.`);
  }
  const held = { owner, context: null as unknown as BrowserContext };
  state.__donceProfile = held;
  // The last session may still be encrypting its sign-ins. Never open a half-packed profile.
  await state.__donceLocking?.catch(() => {});
  try {
    unlockProfile(dataDir("browser-profile"));
    held.context = await firstAvailable((channel) =>
      chromium.launchPersistentContext(dataDir("browser-profile"), {
        channel,
        headless: headless(),
        // DONEONCE_DEBUG_PORT lets the tests drive this window. Never set by the app.
        args: process.env.DONEONCE_DEBUG_PORT ? [...args, `--remote-debugging-port=${process.env.DONEONCE_DEBUG_PORT}`] : args,
        viewport: null,
        acceptDownloads: true,
      }),
    );
  } catch (err) {
    state.__donceProfile = null;
    throw err;
  }
  await fence(held.context);
  held.context.on("close", () => {
    if (state.__donceProfile === held) state.__donceProfile = null;
    // Sign-ins are encrypted at rest whenever the browser is closed.
    if (!state.__donceProfile) state.__donceLocking = lockProfileWhenClosed(dataDir("browser-profile"));
  });
  return held.context;
}

export async function closeProfile(owner?: string) {
  const held = state.__donceProfile;
  if (!held || (owner && held.owner !== owner)) return;
  state.__donceProfile = null;
  await held.context?.close().catch(() => {});
}

const LOCAL_HOST = /^(127(\.\d+){3}|localhost|\[::1\]|0\.0\.0\.0)$/;
export const isLocalOrigin = (origin: string) => /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(origin);
