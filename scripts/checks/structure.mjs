// Page structure: one h1, headings never skip a level, the "Under the hood" band is a labelled section with an h2.
import { openPage, makeReporter, urlArg } from "./lib.mjs";

const { report, finish } = makeReporter();
const b = await openPage(urlArg(), { width: 1440, height: 1000 });
const heads = await b.ev(`[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => ({ level: +h.tagName[1], text: h.textContent.trim().slice(0, 30) }))`);
const h1s = heads.filter((h) => h.level === 1).length;
const skips = heads.filter((h, i) => i > 0 && h.level > heads[i - 1].level + 1).map((h) => `${h.text} (h${h.level})`);
report(h1s === 1, "exactly one h1", `h1 count: ${h1s}`);
report(skips.length === 0, "headings never skip a level", skips.length ? "skips: " + skips.join(", ") : heads.map((h) => "h" + h.level).join(" "));
const label = await b.ev(`(()=>{const s=document.getElementById('under-the-hood');const id=s.getAttribute('aria-labelledby');const t=document.getElementById(id);return {tag:s.tagName, labelledby:id, title:t&&t.textContent.trim(), titleTag:t&&t.tagName}})()`);
report(label.tag === "SECTION" && !!label.title && label.titleTag === "H2", "the band is a labelled section whose title is an h2", JSON.stringify(label));
const lists = await b.ev(`[...document.querySelectorAll('#under-the-hood ul')].map(u => u.getAttribute('aria-label'))`);
report(lists.length > 0 && lists.every(Boolean), "the band's lists have names", JSON.stringify(lists));
b.close();
finish();
