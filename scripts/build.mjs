import { rmSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import vm from "node:vm";
import { build } from "esbuild";

// The catalog is local, checked-in application code. Never publish the checkout.
const catalog = vm.runInNewContext(readFileSync("library.js", "utf8") +
  "\n[...Object.values(library).map(e => e.file), ...Object.values(studies)]");
for (const file of catalog) {
  if (!/^(assets\/exercises|illustrated)\/[a-z-]+\.(mp4|png)$/.test(file))
    throw Error("Unexpected catalog path " + file);
}
const common = [
  ...catalog.filter(path => path.startsWith("illustrated/")).map(path => path.replace(".mp4", ".webp")),
  "index.html", "review.html", "illustrated/index.html", "illustrated/jumping-jacks.mp4",
  "style.css", "routines.png", "routines.webp", "apple-touch-icon.png", "icon.svg", "manifest.json",
  "library.js", "media.js", "history-store.js", "scheduler.js", "history-db.js", "progress.js", "app.js", "guided.js", "custom-routines.js", ...catalog,
];
export const previewFiles = ["index.html", "ui.css", "ui.js"];
for (const target of ["web", "mobile"]) {
  const root = "dist/" + target;
  const files = target === "web" ? [...common, "sw.js"] : common;
  mkdirSync(root, { recursive: true });
  for (const path of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (path.isSymbolicLink()) throw Error("Unexpected symlink " + path.name);
  }
  for (const entry of readdirSync(root, { recursive: true })) {
    const path = entry.replaceAll("\\", "/");
    if (target === "web" && (path === "account.js" || path === "preview" ||
        previewFiles.some(file => path === "preview/" + file))) continue;
    if (target === "mobile" && path === "native-controls.js") continue;
    if (!files.some(f => f === path || f.startsWith(path + "/")))
      throw Error("Unexpected build output, inspect before rebuilding " + root + "/" + path);
  }
  if (target === "web") rmSync(root + "/account.js", {force:true});
  if (target === "web") rmSync(root + "/preview", {recursive:true, force:true});
  for (const file of files) {
    let body = readFileSync(file);
    if (target === "mobile" && file === "index.html") {
      const controls = readFileSync("src/native-controls.html", "utf8");
      body = body.toString()
        .replace('<html lang="en">', '<html lang="en" data-bundled>')
        .replace("</dialog>", controls + "</dialog>")
        .replace('  <script src="custom-routines.js"></script>',
          '  <script src="custom-routines.js"></script>\n  <script src="native-controls.js"></script>');
    }
    mkdirSync(dirname(root + "/" + file), { recursive: true });
    writeFileSync(root + "/" + file, body);
  }
  if (target === "mobile") {
    await build({entryPoints:["src/native-controls.js"],bundle:true,format:"iife",target:"es2020",
      outfile:root+"/native-controls.js",minify:true,legalComments:"inline"});
  }
  console.log(root, files.length + Number(target === "mobile"), "files");
}
