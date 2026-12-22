// Run only on the disposable Hosting output, never on the Pages source.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const sha = process.env.GITHUB_SHA;
assert.match(sha, /^[0-9a-f]{40}$/);
const root = "dist/web/";
function replace(file, from, to) {
  const text = readFileSync(root + file, "utf8");
  assert.equal(text.split(from).length, 2, file);
  writeFileSync(root + file, text.replace(from, to));
}
replace("index.html", "<main>", `<main>
  <aside style="background:#ffe4ac;color:#342915;padding:8px;text-align:center">
    Staging · ${sha.slice(0,7)} · Test data only
  </aside>`);
const sourceCache = readFileSync(root + "sw.js", "utf8").match(/const CACHE = "mission15-v[0-9.]+";/);
assert.ok(sourceCache);
replace("sw.js", sourceCache[0], `const CACHE = "mission15-v0.${BigInt("0x" + sha)}";`);
