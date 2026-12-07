// Nothing on the page may move by itself for more than 5 seconds (WCAG 2.2.2).
// Lists every animation still running 6.5 s after load and fails if one runs forever or ends later than 5 s.
import { launch, urlArg } from "./lib.mjs";

const b = await launch({ width: 1440, height: 900 });
await b.send("Page.navigate", { url: urlArg() });
await b.sleep(6500);
const running = await b.ev(`document.getAnimations().filter(a => a.playState === 'running').map(a => {
  const t = a.effect.getComputedTiming();
  return { name: a.animationName || a.transitionProperty || '(web animation)', endsAtMs: t.endTime === Infinity ? 'never' : Math.round(t.endTime), target: (a.effect.target?.className?.toString?.() || a.effect.target?.tagName || '').slice(0, 40) };
})`);
const bad = running.filter((r) => r.endsAtMs === "never" || r.endsAtMs > 5000);
console.log("animations still running 6.5 s after load:", JSON.stringify(running));
console.log(bad.length ? `FAIL  ${bad.length} animation(s) outlast 5 s: ${bad.map((r) => r.name).join(", ")}` : "PASS  nothing outlasts 5 s");
b.close();
process.exit(bad.length ? 1 : 0);
