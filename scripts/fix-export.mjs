// Next.js on Windows writes some page-data files into folders; the browser asks for dot-separated names.
// Also adds .nojekyll, without which GitHub Pages ignores the _next folder.
import { readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

function flatten(dir, target, prefix) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const from = path.join(dir, entry.name), name = `${prefix}.${entry.name}`;
    if (entry.isDirectory()) flatten(from, target, name);
    else renameSync(from, path.join(target, name));
  }
}
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith("__next.")) { flatten(full, dir, entry.name); rmSync(full, { recursive: true }); }
    else if (entry.name !== "_next") walk(full);
  }
}
walk("out");
writeFileSync("out/.nojekyll", "");
