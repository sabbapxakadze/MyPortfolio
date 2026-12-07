// The "Under the hood" band: it looks the same in light and dark mode, and its text has enough contrast on the real pixels.
// The last step proves the contrast measurement can fail, by painting some text a deliberately faint grey.
import { openPage, makeReporter, collectTextExpr, contrastRows, urlArg } from "./lib.mjs";

const url = urlArg();
const { report, finish } = makeReporter();

const colours = async (scheme) => {
  const b = await openPage(url, { width: 1440, height: 1000, scheme });
  const v = await b.ev(`(()=>{const s=getComputedStyle(document.getElementById('under-the-hood'));return s.backgroundColor+' | '+s.color})()`);
  b.close();
  return v;
};
const light = await colours("light");
const dark = await colours("dark");
report(light === dark, "band colours are identical in light and dark mode", `light: ${light}\n        dark:  ${dark}`);

async function measure(width, height, scheme, injectCss) {
  const b = await openPage(url, { width, height, scheme });
  if (injectCss) await b.ev(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(injectCss)};document.head.appendChild(s)})()`);
  await b.ev(`(()=>{const el=document.getElementById('under-the-hood');window.scrollTo({top:el.offsetTop,behavior:'instant'})})()`);
  await b.sleep(700);
  const rows = await contrastRows(b, await b.ev(collectTextExpr("#under-the-hood", false, 0)));
  b.close();
  return rows;
}

for (const [width, height] of [[1440, 1000], [390, 2600]]) {
  for (const scheme of ["dark", "light"]) {
    const rows = await measure(width, height, scheme);
    const bad = rows.filter((r) => r.ratio < r.need);
    const min = rows.reduce((a, r) => Math.min(a, r.ratio), Infinity);
    report(rows.length > 5 && bad.length === 0, `contrast, ${rows.length} texts, ${scheme}, ${width}px wide`, `lowest ratio ${min}:1` + (bad.length ? "  too low: " + bad.map((r) => `${r.text} ${r.ratio}<${r.need}`).join("; ") : ""));
  }
}

const faint = await measure(1440, 1000, "dark", "#under-the-hood .text-band-muted{color:#3a3a3c !important}");
const flagged = faint.filter((r) => r.ratio < r.need);
report(flagged.length > 0, "proof: the measurement flags text that is made deliberately faint (it SHOULD find some)", `${flagged.length} of ${faint.length} flagged`);
finish();
