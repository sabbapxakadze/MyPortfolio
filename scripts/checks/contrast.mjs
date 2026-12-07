// Real-pixel contrast for EVERY text on the page, in both themes: scroll through the page, hide the text, screenshot what is
// behind it, and compare. This catches what the colour tokens alone cannot: text over the hero glow, the frosted top bar over
// the dark band, text inside a shadow.
//   node scripts/checks/contrast.mjs [url]
//   node scripts/checks/contrast.mjs --proof                     proves the check can fail (faint text must be flagged)
//   node scripts/checks/contrast.mjs --cases dark:390:844,light:1440:900
import { launch, openPage, collectTextExpr, contrastRows, makeReporter, urlArg } from "./lib.mjs";

const url = urlArg();
const args = process.argv.slice(2);
const proof = args.includes("--proof");
const casesFlag = args[args.indexOf("--cases") + 1];
const cases = casesFlag && args.includes("--cases")
  ? casesFlag.split(",").map((c) => c.split(":")).map(([s, w, h]) => [s, +w, +h])
  : proof
    ? [["dark", 1440, 900]]
    : [["dark", 1440, 900], ["light", 1440, 900], ["dark", 768, 1024], ["light", 768, 1024], ["dark", 390, 844], ["light", 390, 844]];

async function run(scheme, width, height, injectCss) {
  const b = await openPage(url, { width, height, scheme, wait: 6500 }); // the hero glow has finished moving
  await b.ev(`document.documentElement.style.scrollBehavior='auto'`);
  if (injectCss) await b.ev(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(injectCss)};document.head.appendChild(s)})()`);
  const rows = [];
  const total = await b.ev(`document.documentElement.scrollHeight`);
  for (let y = 0; y < total; y += Math.round(height * 0.55)) {
    await b.ev(`window.scrollTo(0, ${y})`);
    await b.sleep(250);
    rows.push(...(await contrastRows(b, await b.ev(collectTextExpr("body", false, 56)))));
  }
  // the fixed top bar, at the very top and once scrolled (then it is frosted over the content)
  for (const y of [0, 2500]) {
    await b.ev(`document.querySelectorAll('header *').forEach(e => delete e.__m)`);
    await b.ev(`window.scrollTo(0, ${y})`);
    await b.sleep(350);
    rows.push(...(await contrastRows(b, await b.ev(collectTextExpr("body", true, 0)))));
  }
  b.close();
  return rows;
}

const { report, finish } = makeReporter("ALL CONTRAST CHECKS PASSED", "CONTRAST CHECK(S) FAILED");
for (const [scheme, width, height] of cases) {
  const rows = await run(scheme, width, height, proof ? ".text-muted-foreground{color:#3a3a3c !important}" : "");
  const bad = rows.filter((r) => r.ratio < r.need);
  const min = rows.reduce((a, r) => Math.min(a, r.ratio), Infinity);
  if (proof) {
    report(bad.length > 0, "proof: faint text is flagged (it SHOULD find some)", `${bad.length} of ${rows.length} flagged`);
  } else {
    const unique = new Map(bad.map((r) => [r.sec + "|" + r.text, r]));
    const worst = [...unique.values()].sort((a, b) => a.ratio - b.ratio).slice(0, 14).map((r) => `${r.ratio}:1 (needs ${r.need})  [${r.sec}]  "${r.text}"`);
    report(bad.length === 0, `${scheme} ${width}px: ${rows.length} texts measured, lowest ${min}:1, ${bad.length} below the minimum`, worst.join("\n        "));
  }
}
finish();
