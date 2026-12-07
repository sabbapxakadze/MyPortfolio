// The FlowDesc screenshots do one lap by themselves (Board, Issues, Analytics, 2.5 s each) and stop.
// Hovering them stops the lap for good, and with reduced motion it never starts.
import { openPage, makeReporter, urlArg } from "./lib.mjs";

const url = urlArg();
const { report, finish } = makeReporter("ALL PASS", "SCENARIO(S) FAILED");
const selected = `[...document.querySelectorAll('#flowdesc [role=tab]')].findIndex(t => t.getAttribute('aria-selected') === 'true')`;
const names = ["Board", "Issues", "Analytics"];

async function scenario(title, { reducedMotion = false, hoverAt = null }, expected) {
  const b = await openPage(url, { width: 1440, height: 900, reducedMotion });
  await b.ev(`(()=>{const p=document.getElementById('shot-panel');window.scrollTo({top:p.getBoundingClientRect().top+scrollY-420,behavior:'instant'})})()`);
  const start = Date.now();
  const samples = [];
  let hovered = false;
  while (Date.now() - start < 9000) {
    const t = Date.now() - start;
    if (hoverAt !== null && !hovered && t >= hoverAt) {
      const r = await b.ev(`(()=>{const r=document.getElementById('shot-panel').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y });
      hovered = true;
    }
    samples.push([t / 1000, await b.ev(selected)]);
    await b.sleep(250);
  }
  const at = (s) => names[samples.filter(([t]) => t <= s).pop()?.[1]] ?? "?";
  report(expected(at), title, `1.0s=${at(1)}  3.0s=${at(3)}  6.0s=${at(6)}  8.5s=${at(8.5)}`);
  b.close();
}

await scenario("lap: Board, then Issues, then Analytics, then stops", {}, (at) => at(1) === "Board" && at(3) === "Issues" && at(6) === "Analytics" && at(8.5) === "Analytics");
await scenario("hovering the screenshots stops it for good", { hoverAt: 1000 }, (at) => at(3) === "Board" && at(8.5) === "Board");
await scenario("reduced motion: it never moves", { reducedMotion: true }, (at) => at(3) === "Board" && at(8.5) === "Board");
finish();
