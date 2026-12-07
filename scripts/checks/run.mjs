// Runs the checks one after another against the built site and prints one line per check.
//   npm run check         quick suite (about 1.5 minutes)
//   npm run check:full    quick suite + real-pixel contrast of the whole page in both themes (several minutes)
// If nothing answers at the address, it builds the site and starts `vite preview` itself, then stops it at the end.
// To test the live site or another address: npm run check -- https://example.com/MyPortfolio/
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEFAULT_URL, urlArg, sleep } from "./lib.mjs";

const full = process.argv.includes("--full");
const url = urlArg();
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const root = here("../../");

const up = async () => {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
};

let preview;
if (!(await up())) {
  if (url !== DEFAULT_URL) {
    console.error(`Nothing answers at ${url}`);
    process.exit(2);
  }
  console.log("No server at " + url + " - building and starting a preview...");
  if (spawnSync(process.execPath, [here("../../node_modules/vite/bin/vite.js"), "build"], { cwd: root, stdio: "inherit" }).status !== 0) process.exit(2);
  preview = spawn(process.execPath, [here("../../node_modules/vite/bin/vite.js"), "preview", "--port", "4173", "--strictPort", "--host", "127.0.0.1"], { cwd: root, stdio: "ignore" });
  for (let i = 0; i < 40 && !(await up()); i++) await sleep(250);
  if (!(await up())) {
    preview.kill();
    console.error("The preview server did not start.");
    process.exit(2);
  }
}

const steps = [
  ["structure (headings, labelled band)", "structure.mjs", []],
  ["fit (no sideways scroll, 8 cases)", "fit.mjs", []],
  ["motion (nothing moves past 5 s)", "motion.mjs", []],
  ["lap (screenshot tour: one lap, stops)", "lap.mjs", []],
  ["full-size link (4 cases)", "fullsize.mjs", []],
  ["band (colours + contrast + proof)", "band.mjs", []],
];
if (full) steps.push(["contrast, whole page, both themes", "contrast.mjs", []]);

const results = [];
for (const [title, file, extra] of steps) {
  console.log(`\n=== ${title} ===`);
  const r = spawnSync(process.execPath, [here(file), url, ...extra], { stdio: "inherit" });
  results.push([title, r.status === 0]);
}
preview?.kill();

console.log("\n=== summary ===");
for (const [title, ok] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${title}`);
const failed = results.filter(([, ok]) => !ok).length;
console.log(failed ? `\n${failed} of ${results.length} check groups FAILED` : `\nall ${results.length} check groups passed`);
process.exit(failed ? 1 : 0);
