// Drives the installed Chrome over its debugging port. No packages needed.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function launch(port = 9333) {
  const dir = mkdtempSync(join(tmpdir(), "cdp-"));
  const chrome = process.env.CHROME_PATH || { win32: "C:/Program Files/Google/Chrome/Application/chrome.exe", darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }[process.platform] || "google-chrome";
  const start = () => spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--disable-extensions", "--hide-scrollbars", "--no-sandbox", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
  const answers = async (seconds) => { for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(250)) if (await fetch(`http://127.0.0.1:${port}/json/version`).catch(() => null)) return true; return false; };
  // The first start on a fresh CI machine can take longer than 15 seconds.
  let p = start();
  if (!await answers(60)) { p.kill(); p = start(); if (!await answers(60)) { p.kill(); throw new Error(`Chrome did not start: ${chrome}`); } }
  return {
    async page({ width = 1280, height = 800, scale = 1, mobile = false, dark = false, reduced = false, js = true } = {}) {
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
      const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
      let id = 0; const wait = new Map(), errors = [], bad = []; let loaded = null;
      ws.onmessage = (m) => { const d = JSON.parse(m.data);
        if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w[1](new Error(d.error.message)) : w[0](d.result); }
        else if (d.method === "Page.loadEventFired") loaded?.();
        else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
        else if (d.method === "Log.entryAdded" && d.params.entry.level === "error") errors.push(d.params.entry.text + " " + (d.params.entry.url || ""));
        else if (d.method === "Network.responseReceived" && d.params.response.status >= 400) bad.push(d.params.response.status + " " + d.params.response.url); };
      const send = (method, params = {}) => new Promise((a, b) => { wait.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
      for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
      if (!js) await send("Emulation.setScriptExecutionDisabled", { value: true });
      return { errors, bad, send,
        async goto(url, settle = 800) { const done = new Promise((r) => (loaded = r)); const r = await send("Page.navigate", { url }); if (r.errorText) throw new Error(r.errorText); await Promise.race([done, sleep(25000)]); await sleep(settle); },
        async eval(expression) { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; },
        async shot(full = false) { const o = { format: "png" }; if (full) { const m = await send("Page.getLayoutMetrics"); o.captureBeyondViewport = true; o.clip = { x: 0, y: 0, width: m.cssContentSize.width, height: m.cssContentSize.height, scale: 1 }; } return Buffer.from((await send("Page.captureScreenshot", o)).data, "base64"); },
        async close() { ws.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => {}); } };
    },
    async close() { p.kill(); await sleep(600); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {} },
  };
}
