// The whole page must be no wider than the screen, in both themes. Measured against the width we ask for, because phone
// emulation silently stretches the viewport to fit wide content.
import { openPage, makeReporter, urlArg } from "./lib.mjs";

const url = urlArg();
const { report, finish } = makeReporter();
for (const scheme of ["dark", "light"]) {
  for (const width of [360, 390, 768, 1440]) {
    const b = await openPage(url, { width, height: 900, scheme });
    const r = await b.ev(`((want) => {
      const de = document.documentElement;
      const clipped = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (o.overflowX !== 'visible' && p !== document.body && p !== de) return true; } return false; };
      const culprits = [...document.body.querySelectorAll('*')]
        .filter((e) => getComputedStyle(e).position !== 'fixed' && e.getBoundingClientRect().right > want + 1 && !clipped(e))
        .map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ').slice(0, 4).join('.'));
      return { pageWidth: de.scrollWidth, want, culprits: culprits.slice(0, 3) };
    })(${width})`);
    report(r.pageWidth <= width && r.culprits.length === 0, `page fits ${width}px, ${scheme}`, JSON.stringify(r));
    b.close();
  }
}
finish();
