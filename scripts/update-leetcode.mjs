// Reads the public LeetCode profile and rewrites the `leetcode` block in src/data/portfolio.ts.
//   npm run leetcode            update the file (then build and deploy to publish it)
//   npm run leetcode -- --dry   only print what would change
// If the fetch fails or the answer looks wrong, it changes nothing and exits with 1.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FILE = fileURLToPath(new URL("../src/data/portfolio.ts", import.meta.url));
async function main() {
const dry = process.argv.includes("--dry");
const src = readFileSync(FILE, "utf8");

const username = src.match(/leetcode:\s*"https:\/\/leetcode\.com\/u\/([^/"]+)\/?"/)?.[1];
if (!username) fail("Could not find the LeetCode link in portfolio.ts.");

const res = await fetch("https://leetcode.com/graphql", {
  method: "POST",
  headers: { "content-type": "application/json", referer: "https://leetcode.com/" },
  body: JSON.stringify({
    query: `query($u:String!){matchedUser(username:$u){submitStatsGlobal{acSubmissionNum{difficulty count}} badges{displayName creationDate}}}`,
    variables: { u: username },
  }),
}).catch((e) => fail("Could not reach LeetCode: " + e.message));
if (!res.ok) fail(`LeetCode answered HTTP ${res.status}.`);
const user = (await res.json())?.data?.matchedUser;
if (!user) fail("LeetCode returned no user. Nothing changed.");

const count = (d) => user.submitStatsGlobal?.acSubmissionNum?.find((r) => r.difficulty === d)?.count;
const [solved, easy, medium, hard] = ["All", "Easy", "Medium", "Hard"].map(count);
if (![solved, easy, medium, hard].every(Number.isInteger) || easy + medium + hard !== solved)
  fail(`The numbers do not add up (All ${solved}, Easy ${easy}, Medium ${medium}, Hard ${hard}). Nothing changed.`);

// same order as LeetCode returns them
const badges = (user.badges ?? []).map((b) => b.displayName);
const unsafe = badges.find((n) => /["\\]|[\r\n]/.test(n));
if (unsafe) fail("A badge name has a quote or backslash: " + unsafe);

const asOf = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const eol = src.includes("\r\n") ? "\r\n" : "\n";
const block = [
  "export const leetcode: LeetCode = {",
  "  url: profile.socials.leetcode,",
  `  asOf: "${asOf}",`,
  `  solved: ${solved},`,
  `  easy: ${easy},`,
  `  medium: ${medium},`,
  `  hard: ${hard},`,
  "  badges: [",
  ...badges.map((n) => `    "${n}",`),
  "  ],",
  "};",
].join(eol);

const re = /export const leetcode: LeetCode = \{[\s\S]*?\r?\n\};/;
if (!re.test(src)) fail("Could not find the `export const leetcode` block in portfolio.ts.");
const next = src.replace(re, () => block);

console.log(`${username}: ${solved} solved (${easy} easy, ${medium} medium, ${hard} hard), ${badges.length} badges, as of ${asOf}`);
if (next === src) console.log("Already up to date.");
else if (dry) console.log("Dry run: file not changed.");
else {
  writeFileSync(FILE, next);
  console.log("Updated src/data/portfolio.ts. Build and deploy to publish.");
}

}

main().catch((e) => {
  console.error("FAILED: " + e.message);
  process.exitCode = 1;
});

function fail(msg) {
  throw new Error(msg);
}
