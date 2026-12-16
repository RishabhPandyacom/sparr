// Copies the Pyodide runtime into public/ so Python in the coding round runs
// from our own origin, in the browser, with no CDN. Only the files a plain
// interpreter needs (no extra packages). Runs before `dev` and `build`; the
// output is gitignored.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "node_modules", "pyodide");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const dest = join(process.cwd(), "public", "pyodide");
const stamp = join(dest, ".version");
const FILES = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

if (existsSync(stamp) && readFileSync(stamp, "utf8") === version) process.exit(0);
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
for (const f of FILES) copyFileSync(join(root, f), join(dest, f));
writeFileSync(stamp, version);
console.log(`pyodide ${version} copied to public/pyodide`);
