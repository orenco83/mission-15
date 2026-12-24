import { previewFiles } from "./build.mjs";
// Run only on the disposable Hosting output, never on the Pages source.
import { readFileSync, writeFileSync, cpSync } from "node:fs";
import assert from "node:assert/strict";

const sha = process.env.GITHUB_SHA;
assert.match(sha, /^[0-9a-f]{40}$/);
const root = "dist/web/";
function replace(file, from, to) {
  const text = readFileSync(root + file, "utf8");
  assert.equal(text.split(from).length, 2, file);
  writeFileSync(root + file, text.replace(from, to));
}
const startup = readFileSync("src/account-startup.html", "utf8");
replace("index.html", "<main>", `${startup}<main hidden>
  <aside style="background:#ffe4ac;color:#342915;padding:8px;text-align:center">
    Staging · ${sha.slice(0,7)} · Test data only
  </aside>`);
const sourceCache = readFileSync(root + "sw.js", "utf8").match(/const CACHE = "mission15-v[0-9.]+";/);
assert.ok(sourceCache);
replace("sw.js", sourceCache[0], `const CACHE = "mission15-v0.${BigInt("0x" + sha)}";`);

// Only the staging build loads the account UI. Bundle the SDK locally for offline use.
const {build} = await import("esbuild");
await build({entryPoints:["src/account.js"], bundle:true, format:"iife", target:"es2020",
  outfile:root+"account.js", minify:true, legalComments:"inline"});
replace("index.html", '<button class="icon" aria-label="Settings"',
  '<button id="accountButton">Sign in</button><button class="icon" aria-label="Settings"');
replace("index.html", "</html>", readFileSync("src/account.html", "utf8")+"\n</html>");
replace("sw.js", '  "./app.js",', '  "./app.js",\n  "./account.js",');

// /latest bypasses older cache-first workers. Keep the same origin for history.
// Version the shell and frame requests together so old tabs cannot mix releases.
const revision = "?build=" + sha.slice(0, 12);
for (const file of ["style.css", "library.js", "media.js", "history-store.js", "scheduler.js", "history-db.js", "progress.js", "app.js", "guided.js", "custom-routines.js", "account.js"]) {
  replace("index.html", file + '"', file + revision + '"');
  const entry = `  "./${file}",`;
  const shared = ["style.css","library.js"].includes(file);
  replace("sw.js", entry, (shared ? entry + "\n" : "") + `  "./${file}${revision}",`);
}
for (const file of ["media.js", "sw.js"])
  replace(file, '".webp"', '".webp' + revision + '"');
replace("sw.js", 'if (request.mode === "navigate") url.search = "";',
  `if (request.mode === "navigate") {
    url.search = "";
    if (url.pathname === "/latest") {
      event.respondWith(fetch(request).catch(() => caches.match(self.registration.scope)));
      return;
    }
  }`);

// UX01 is an isolated design review. Keep it outside the app shell and mobile bundle.
for (const file of previewFiles) cpSync("prototypes/ux/" + file, root + "preview/" + file);
