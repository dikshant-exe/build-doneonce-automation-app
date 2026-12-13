const $ = (id) => document.getElementById(id);
const call = (msg) => chrome.runtime.sendMessage(msg);
const show = (text) => ($("status").textContent = text);

chrome.storage.local.get("server").then(({ server }) => server && ($("server").value = server));
call({ type: "status" }).then((r) => show(r.data ? r.data.error ?? "Recording." : "Not recording."));

$("start").onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.storage.local.set({ server: $("server").value });
  const r = await call({ type: "start", server: $("server").value, code: $("code").value.trim(), tabId: tab.id });
  show(r.ok ? "Recording. Do the task, then press Stop." : r.error);
};
$("stop").onclick = async () => {
  await call({ type: "stop" });
  show("Stopped. Now press Stop and Compile in DoneOnce.");
};
