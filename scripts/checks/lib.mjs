// Shared helpers for the checks: start Chrome or Edge, drive it over the DevTools protocol, report PASS/FAIL,
// and measure text contrast on the real rendered pixels.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const DEFAULT_URL = process.env.CHECK_URL ?? "http://127.0.0.1:4173/MyPortfolio/";
/** The first http(s) argument on the command line, or the default preview address. */
export const urlArg = () => process.argv.slice(2).find((a) => /^https?:\/\//.test(a)) ?? DEFAULT_URL;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CANDIDATES = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/microsoft-edge",
].filter(Boolean);

function findBrowser() {
  const hit = CANDIDATES.find((p) => existsSync(p));
  if (!hit) throw new Error("No Chrome or Edge found. Set the BROWSER environment variable to the full path of one.");
  return hit;
}

const live = new Set();
process.on("exit", () => live.forEach((child) => child.kill()));

/**
 * Starts a headless browser with a throwaway profile. Returns `send` (raw protocol call), `ev` (evaluate JavaScript in the
 * page and return its value), `sleep`, `problems` (console errors and exceptions seen) and `close`.
 */
export async function launch({ width = 1280, height = 800, dpr = 1, scheme = "dark", reducedMotion = false } = {}) {
  const profile = mkdtempSync(join(tmpdir(), "portfolio-check-"));
  const port = 9300 + Math.floor(Math.random() * 500);
  const browser = spawn(
    findBrowser(),
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      `--remote-debugging-port=${port}`,
      `--window-size=${width},${height}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );
  live.add(browser);
  browser.on("exit", () => {
    live.delete(browser);
    rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
  });

  let targets;
  for (let i = 0; i < 50; i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      if (targets.length) break;
    } catch {
      /* the browser is still starting */
    }
    await sleep(200);
  }
  if (!targets?.length) throw new Error("The browser did not start.");
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const problems = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) pending.get(d.id)(d);
    if (d.method === "Runtime.exceptionThrown") problems.push("exception: " + d.params.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error")
      problems.push("console.error: " + d.params.args.map((a) => a.value ?? a.description).join(" "));
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id;
      pending.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const ev = async (expression) =>
    (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile: width < 600 });
  const features = [{ name: "prefers-color-scheme", value: scheme }];
  if (reducedMotion) features.push({ name: "prefers-reduced-motion", value: "reduce" });
  await send("Emulation.setEmulatedMedia", { features });
  return {
    send,
    ev,
    sleep,
    problems,
    close: () => {
      try {
        ws.close();
      } catch {
        /* already closed */
      }
      browser.kill();
    },
  };
}

/** Opens the page in the given theme and size, and waits for it to settle. */
export async function openPage(url, { width, height, scheme = "dark", wait = 2500, dpr = 1, reducedMotion = false }) {
  const b = await launch({ width, height, dpr, scheme, reducedMotion });
  await b.send("Page.navigate", { url });
  await b.ev(`localStorage.setItem('theme','${scheme}')`);
  await b.send("Page.reload");
  await b.sleep(wait);
  return b;
}

/** Prints PASS or FAIL lines and keeps count. `finish()` prints the total and exits with 1 if anything failed. */
export function makeReporter(allPassed = "ALL CHECKS PASSED", someFailed = "CHECK(S) FAILED") {
  let failed = 0;
  return {
    report(ok, title, detail = "") {
      if (!ok) failed++;
      console.log(`${ok ? "PASS" : "FAIL"}  ${title}${detail ? "\n        " + detail : ""}`);
    },
    finish() {
      console.log(failed ? `\n${failed} ${someFailed}` : `\n${allPassed}`);
      process.exit(failed ? 1 : 0);
    },
  };
}

/** Expression that lists the visible texts under `root` (not under the fixed top bar unless `onlyHeader`) with their colour and place. */
export const collectTextExpr = (root, onlyHeader, skipTop) => `(() => {
  const out = []; const seen = new Set();
  const walker = document.createTreeWalker(document.querySelector(${JSON.stringify(root)}), NodeFilter.SHOW_TEXT); let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (el.closest('script,style,noscript')) continue;
    if (${onlyHeader} !== !!el.closest('header')) continue;
    if (el.__m) continue;
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.top < ${skipTop} || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
    const cs = getComputedStyle(el);
    let op = 1; for (let p = el; p; p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity);
    el.__m = true;
    const sec = el.closest('header') ? 'header' : (el.closest('section[id]') || {}).id || (el.closest('footer') ? 'footer' : '?');
    out.push({ text: t.slice(0, 38), color: cs.color, op, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight), x: r.x, y: r.y, w: r.width, h: r.height, sec });
  }
  return out; })()`;

const measureExpr = (items, png) => `(async () => {
  const items = ${JSON.stringify(items)};
  const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,${png}')).blob());
  const c = new OffscreenCanvas(bmp.width, bmp.height); const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
  return items.map((it) => {
    const m = it.color.match(/[\\d.]+/g).map(Number);
    const a = (m.length > 3 ? m[3] : 1) * it.op;
    let worst = Infinity;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      const px = Math.min(bmp.width - 1, Math.max(0, Math.round(it.x + ((i + 0.5) * it.w) / 8)));
      const py = Math.min(bmp.height - 1, Math.max(0, Math.round(it.y + ((j + 0.5) * it.h) / 4)));
      const d = g.getImageData(px, py, 1, 1).data;
      const fr = a * m[0] + (1 - a) * d[0], fg = a * m[1] + (1 - a) * d[1], fb = a * m[2] + (1 - a) * d[2];
      const L1 = lum(fr, fg, fb), L2 = lum(d[0], d[1], d[2]);
      worst = Math.min(worst, (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
    }
    const large = it.size >= 24 || (it.size >= 18.66 && it.weight >= 700);
    return { text: it.text, sec: it.sec, ratio: Math.round(worst * 100) / 100, need: large ? 3 : 4.5 };
  }); })()`;

/**
 * Real-pixel contrast: hides every text, takes a screenshot of what is behind it, and compares each text colour (mixed with
 * the background when it is see-through) with the worst of 32 pixels behind it. Needs 4.5:1, or 3:1 for large text.
 */
export async function contrastRows(b, items) {
  if (!items.length) return [];
  await b.ev(`(()=>{const s=document.createElement('style');s.id='hide-text';s.textContent='*{color:transparent !important;-webkit-text-fill-color:transparent !important;text-shadow:none !important}';document.head.appendChild(s)})()`);
  await b.sleep(120);
  const png = (await b.send("Page.captureScreenshot", { format: "png" })).result.data;
  await b.ev(`document.getElementById('hide-text').remove()`);
  return b.ev(measureExpr(items, png));
}
