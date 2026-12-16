// Copies Monaco's prebuilt AMD bundle into public/ so the coding interview
// loads the editor from our own origin instead of a third-party CDN.
// Runs before `dev` and `build`; the output is gitignored.
import { cpSync, existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

// The package's "exports" map hides package.json from require.resolve.
const root = join(process.cwd(), "node_modules", "monaco-editor");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const src = join(root, "min", "vs");
const dest = join(process.cwd(), "public", "monaco", "vs");
const stamp = join(process.cwd(), "public", "monaco", ".version");

if (existsSync(stamp) && readFileSync(stamp, "utf8") === version) process.exit(0);
rmSync(join(process.cwd(), "public", "monaco"), { recursive: true, force: true });
cpSync(src, dest, { recursive: true });
writeFileSync(stamp, version);
console.log(`monaco-editor ${version} copied to public/monaco/vs`);
