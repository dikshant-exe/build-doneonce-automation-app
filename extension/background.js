// Holds the session, injects the recorder into the one tab being taught, and
// forwards events to the local DoneOnce service. Nothing runs until start().
const getSession = async () => (await chrome.storage.session.get("session")).session;
const setSession = (session) => chrome.storage.session.set({ session });
const isLocal = (url) => /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url ?? "");

async function start({ server, code, tabId }) {
  const base = new URL(server).origin;
  if (!isLocal(base + "/")) throw new Error("The DoneOnce address must be on this computer.");
  const tab = await chrome.tabs.get(tabId);
  if (!isLocal(tab.url)) throw new Error("Only pages on localhost or 127.0.0.1 can be recorded.");
  const res = await fetch(`${base}/api/recordings/pair`, { method: "POST", headers: { "x-donce-pair": code } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Pairing failed (${res.status})`);
  await setSession({ base, code: code.toUpperCase(), id: data.id, tabId, seq: 0, followingLink: false, error: null });
  await inject(tabId);
  return data;
}

const inject = (tabId) => chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });

async function stop() {
  const session = await getSession();
  if (session) await chrome.tabs.sendMessage(session.tabId, { type: "stop" }).catch(() => {});
  await chrome.storage.session.remove("session");
}

// Events are sent one at a time so their order is preserved.
let queue = Promise.resolve();
async function send(event, tabId) {
  const session = await getSession();
  if (!session || session.tabId !== tabId) return;
  // A page load caused by a recorded link click is not a second action.
  if (event.type === "navigate" && session.followingLink) {
    await setSession({ ...session, followingLink: false });
    return;
  }
  const seq = Date.now() * 100 + (session.seq % 100);
  const res = await fetch(`${session.base}/api/recordings/${session.id}/events`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-donce-pair": session.code },
    body: JSON.stringify({ events: [{ ...event, seq, source: "extension" }] }),
  }).catch(() => null);
  const error = res?.ok ? null : res ? `Event refused (${res.status}). Is the session still recording?` : "DoneOnce is not reachable.";
  await setSession({ ...session, seq: session.seq + 1, followingLink: event.type === "click" && !!event.target?.href, error });
}

chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  const session = await getSession();
  if (session?.tabId === tabId && info.status === "complete" && isLocal(tab.url)) await inject(tabId).catch(() => {});
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === "event") {
    queue = queue.then(() => send(msg.event, sender.tab?.id)).catch(() => {});
    return false;
  }
  const work = msg.type === "start" ? start(msg) : msg.type === "stop" ? stop() : getSession();
  work.then((data) => reply({ ok: true, data })).catch((e) => reply({ ok: false, error: e.message }));
  return true;
});

// Used by the automated test.
globalThis.donce = { start, stop };
