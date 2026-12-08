// Minimal Chrome driver over the DevTools protocol: real mouse clicks and typing.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ width = 1366, height = 900, mobile = false } = {}) {
  const port = 9600 + Math.floor(Math.random() * 300);
  const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
    "--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`, `--window-size=${width},${height}`,
    "--user-data-dir=" + process.env.TMPDIR + "cdp-ui-" + Date.now() + Math.random(), "about:blank",
  ], { stdio: "ignore" });
  let targets;
  for (let i = 0; i < 40; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((t) => t.type === "page")) break; } catch {} await sleep(400); }
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0; const pending = {}; const errors = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; }
    else if (m.method === "Runtime.exceptionThrown") errors.push("EXC " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 400));
    else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("ERR " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 8000));
    else if (m.method === "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true });
  });
  const send = (method, params = {}) => new Promise((r) => { pending[++id] = (m) => r(m.result ?? m); ws.send(JSON.stringify({ id, method, params })); });
  await send("Runtime.enable"); await send("Page.enable"); await send("DOM.enable"); await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  const P = {
    errors, send,
    async eval(expr) { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)); return r.result?.value; },
    async cookie(token) { await send("Network.setCookie", { name: "mh_token", value: token, domain: "localhost", path: "/", httpOnly: true }); },
    async go(url, wait = 2500) { await send("Page.navigate", { url }); await sleep(wait); await P.waitFor("document.readyState === 'complete'", 60000); await P.hydrated(); await sleep(800); },
    // React attaches __reactProps to elements once a segment has hydrated.
    async hydrated(ms = 60000) { return P.waitFor("[...document.querySelectorAll('button,a,input')].some(e => Object.keys(e).some(k => k.startsWith('__reactProps')))", ms); },
    async waitFor(expr, ms = 30000) { const end = Date.now() + ms; while (Date.now() < end) { try { if (await P.eval(`!!(${expr})`)) return true; } catch {} await sleep(300); } throw new Error("timeout waiting for: " + expr); },
    async waitText(text, ms = 30000) { return P.waitFor(`document.body && document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`, ms); },
    async hasText(text) { return P.eval(`document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`); },
    // Locate an element: CSS selector, or {text, tag} matching visible text (exact first, then contains).
    async rect(target) {
      const finder = typeof target === "string"
        ? `document.querySelector(${JSON.stringify(target)})`
        : `(() => { const want = ${JSON.stringify((target.text ?? "").toLowerCase())}; const tags = ${JSON.stringify(target.tag ?? "button,a,[role=option],[role=button],label,[role=radio],[role=tab]")};
            const els = [...document.querySelectorAll(tags)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
            return els.find(e => e.innerText.trim().toLowerCase() === want) || els.find(e => e.innerText.trim().toLowerCase().includes(want)) || els.find(e => (e.getAttribute('aria-label')||'').toLowerCase().includes(want)); })()`;
      const found = await P.eval(`(() => { const e = ${finder}; if (!e) return false; window.__t = e; e.scrollIntoView({block:'center', behavior:'instant'}); return true; })()`);
      if (!found) return null;
      await sleep(250);
      return P.eval(`(() => { const r = window.__t.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
    },
    async click(target, { optional = false } = {}) {
      let r = null; const end = Date.now() + 15000;
      while (!r && Date.now() < end) { r = await P.rect(target); if (!r) await sleep(300); }
      if (!r) { if (optional) return false; throw new Error("not found: " + JSON.stringify(target)); }
      await sleep(150);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 });
      await sleep(400); return true;
    },
    async type(selector, text, { clear = true } = {}) {
      await P.click(selector);
      if (clear) { await P.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.select && e.select(); })()`); await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 }); }
      await send("Input.insertText", { text }); await sleep(200);
    },
    async key(key, code = key, vk = 0) { await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk }); await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk }); await sleep(250); },
    async upload(selector, files) {
      const doc = await send("DOM.getDocument", { depth: -1 });
      const { nodeId } = await send("DOM.querySelector", { nodeId: doc.root.nodeId, selector });
      if (!nodeId) throw new Error("no file input " + selector);
      await send("DOM.setFileInputFiles", { nodeId, files }); await sleep(1500);
    },
    async shot(path) { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 55 }); writeFileSync(path, Buffer.from(data, "base64")); },
    url() { return P.eval("location.pathname + location.search"); },
    close() { ws.close(); chrome.kill(); },
  };
  return P;
}
export { sleep };
