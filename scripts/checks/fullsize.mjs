// The FlowDesc screenshot links to its own full-size file. On phones a small "Open full size" label says so.
import { openPage, makeReporter, urlArg } from "./lib.mjs";

const url = urlArg();
const { report, finish } = makeReporter();

for (const [scheme, width, height, phone] of [["dark", 390, 844, true], ["light", 390, 844, true], ["dark", 1440, 900, false], ["light", 1440, 900, false]]) {
  const b = await openPage(url, { width, height, scheme, wait: 3000 });
  const r = await b.ev(`(async () => {
    const links = [...document.getElementById('shot-panel').querySelectorAll('a')].filter((a) => a.checkVisibility());
    const a = links[0];
    const label = a && [...a.querySelectorAll('span')].find((s) => /open full size/i.test(s.textContent));
    let status = null, type = null;
    if (a) { const res = await fetch(a.href); status = res.status; type = res.headers.get('content-type'); }
    return { visibleLinks: links.length, href: a && a.getAttribute('href'), target: a && a.target, rel: a && a.rel,
             labelShown: !!(label && label.checkVisibility()), srText: !!(a && /opens the full-size image/i.test(a.textContent)), status, type };
  })()`);
  const where = `${scheme} ${width}px`;
  report(r.visibleLinks === 1 && new RegExp(`/flowdesc/board-${scheme}\\.webp$`).test(r.href || ""), `${where}: the visible screenshot is one link to its own full-size file`, JSON.stringify({ visibleLinks: r.visibleLinks, href: r.href }));
  report(r.target === "_blank" && /noreferrer/.test(r.rel || ""), `${where}: opens in a new tab safely`, `target=${r.target} rel=${r.rel}`);
  report(r.status === 200 && /image\/webp/.test(r.type || ""), `${where}: the file really loads`, `HTTP ${r.status} ${r.type}`);
  report(r.labelShown === phone, `${where}: "Open full size" label ${phone ? "is shown on phones" : "is hidden on desktop"}`, `shown=${r.labelShown}`);
  report(r.srText, `${where}: screen readers are told it opens the full-size image`);
  b.close();
}
finish();
