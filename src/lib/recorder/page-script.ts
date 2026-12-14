/**
 * Injected into pages of the DoneOnce browser while teaching. Plain JavaScript:
 * it runs inside the site, so it may not import anything. Sensitive values are
 * dropped here, before they leave the page.
 */
export const PAGE_SCRIPT = String.raw`
(() => {
  // Keep the only line to the recorder to ourselves: scripts on the page, and
  // frames inside it, must not be able to add steps you never did.
  const report = window.__donceSend;
  delete window.__donceSend;
  if (window.top !== window || window.__donceOn || !report) return;
  window.__donceOn = true;
  const SENSITIVE = /(pass|pwd|secret|token|api[-_ ]?key|otp|one[-_ ]?time|security code|cvv|cvc|credit|card ?number|ssn|\bpin\b)/i;
  const emitted = new Map(), timers = new Map();
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim().slice(0, 200) || undefined;
  const esc = (s) => s.replace(/["\\]/g, "\\$&");
  const EDITABLE = "input,textarea,select,[contenteditable=''],[contenteditable=true]";
  const CLICKABLE = "a,button,summary,label[for],input[type=submit],input[type=button],input[type=checkbox],input[type=radio],[role=button],[role=link],[role=menuitem],[role=tab],[role=option],[role=checkbox]";

  // A wrapping <label> also contains the control's options and text; drop them.
  const labelText = (node) => {
    if (!node) return undefined;
    const copy = node.cloneNode(true);
    copy.querySelectorAll("input,select,textarea").forEach((c) => c.remove());
    return clean(copy.textContent);
  };

  const labelFor = (el) =>
    clean(el.getAttribute("aria-label")) ||
    (el.id ? clean(document.querySelector('label[for="' + esc(el.id) + '"]')?.textContent) : undefined) ||
    (el.matches("input,textarea,select") ? labelText(el.closest("label")) : undefined);

  const cssFor = (el) => {
    const tag = el.tagName.toLowerCase();
    if (el.id && !/\d{3,}|[:]/.test(el.id)) return "#" + CSS.escape(el.id);
    for (const a of ["name", "aria-label", "placeholder"]) {
      const v = el.getAttribute(a);
      if (v) return tag + "[" + a + '="' + esc(v) + '"]';
    }
    return undefined;
  };

  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const field = el.matches(EDITABLE);
    const label = labelFor(el);
    const text = field ? undefined : clean(el.textContent || el.value);
    return {
      tag,
      role: el.getAttribute("role") || (tag === "button" ? "button" : tag === "a" ? "link" : undefined),
      name: field ? undefined : clean(el.getAttribute("aria-label")) || text,
      label,
      testId: el.getAttribute("data-testid") || undefined,
      type: el.getAttribute("type") || (tag === "button" && el.form ? "submit" : undefined),
      placeholder: el.getAttribute("placeholder") || undefined,
      href: tag === "a" ? el.href : undefined,
      nameAttr: el.getAttribute("name") || undefined,
      css: cssFor(el),
      text,
    };
  };

  const send = (event) => report({ redacted: false, ...event, ts: new Date().toISOString(), origin: location.origin, url: location.href });

  const record = (el) => {
    if (!el?.matches?.(EDITABLE)) return;
    if (["checkbox", "radio", "hidden", "submit", "button"].includes(el.type)) return;
    clearTimeout(timers.get(el));
    const value = el.type === "file" ? (el.files?.[0]?.name ?? "") : el.isContentEditable ? el.innerText : el.value;
    if (emitted.get(el) === value) return;
    emitted.set(el, value);
    const target = describe(el);
    const hay = [target.nameAttr, target.label, target.placeholder, el.autocomplete].filter(Boolean).join(" ");
    if (el.type === "password" || SENSITIVE.test(hay)) return send({ type: "fill", target, redacted: true, redactionReason: "sensitive field" });
    send({ type: el.type === "file" ? "upload" : el.tagName === "SELECT" ? "select" : "fill", target, value });
  };

  // Save anything still being typed before the action that uses it.
  const flush = (except) => { for (const el of [...timers.keys()]) if (el !== except) { record(el); timers.delete(el); } };

  addEventListener("click", (e) => {
    if (!e.isTrusted) return; // a click made by the page is not yours
    const el = e.target.closest?.(CLICKABLE);
    // e.detail is 0 for the click a browser invents when Enter submits a form.
    if (!el || e.detail === 0 && document.activeElement !== el) return;
    if (el.matches("input[type=file]") || (el.tagName === "LABEL" && el.control)) return;
    flush();
    send({ type: "click", target: describe(el) });
  }, true);
  addEventListener("keydown", (e) => {
    if (!e.isTrusted) return;
    const el = e.target;
    if (e.key !== "Enter" || !el.matches?.("input") || ["checkbox", "radio", "button", "submit"].includes(el.type)) return;
    flush(); record(el);
    send({ type: "press", target: describe(el), value: "Enter" });
  }, true);
  const typed = (e) => {
    if (!e.isTrusted) return;
    const el = e.target.closest?.(EDITABLE);
    if (!el) return;
    flush(el); // an earlier field must be recorded before this one
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(() => record(el), 600));
  };
  addEventListener("input", typed, true);
  addEventListener("change", (e) => { if (!e.isTrusted) return; flush(e.target); record(e.target); }, true);
  addEventListener("focusout", (e) => timers.has(e.target) && record(e.target), true);

  const mount = () => {
    const badge = document.createElement("div");
    badge.textContent = "● DoneOnce is recording";
    badge.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#b42318;color:#fff;font:600 12px system-ui;padding:6px 10px;border-radius:6px;pointer-events:none";
    document.documentElement.append(badge);
  };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", mount) : mount();
})();
`;
