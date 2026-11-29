/**
 * Packages dist/ into a zip ready for AMO upload (web-ext sign / store submit).
 * AMO requires the archive to contain manifest.json at its root, so we zip the
 * *contents* of dist/ rather than the dist folder itself.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const AdmZip = require("adm-zip");

const root = path.resolve(import.meta.dirname, "..");
const distDir = path.join(root, "dist");
const manifestPath = path.join(distDir, "manifest.json");

if (!fs.existsSync(manifestPath)) {
  console.error(
    `\u2717 ${path.relative(root, manifestPath)} not found. Run "npm run build" first.`
  );
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
if (!manifest.version) {
  console.error(`\u2717 manifest.json has no "version" field — cannot name the zip.`);
  process.exit(1);
}

const zip = new AdmZip();
for (const entry of fs.readdirSync(distDir, { recursive: true })) {
  const abs = path.join(distDir, entry);
  // Skip directories and macOS resource forks; adm-zip adds parent dirs implicitly.
  if (fs.statSync(abs).isDirectory() || entry.includes("__MACOSX")) continue;
  const dir = path.dirname(entry).replace(/\\/g, "/");
  zip.addLocalFile(abs, dir === "." ? "" : dir);
}

// Include project-level license and attribution documents in the distributable.
for (const file of ["LICENSE", "CONTRIBUTORS.md", "THIRD-PARTY-NOTICES.md", "TRADEMARKS.md"]) {
  zip.addLocalFile(path.join(root, file));
}

const outPath = path.join(root, `atrium-${manifest.version}.zip`);
zip.writeZip(outPath);
console.log(`\u2713 Packaged ${zip.getEntryCount()} files → ${path.basename(outPath)}`);

// Provide an unbundled source snapshot and matching archive for Firefox review.
const sourceDir = path.join(root, `atrium-${manifest.version}-source`);
const sourceDirectories = [".github", "public", "scripts", "src"];
const sourceFiles = [
  ".gitignore",
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "CONTRIBUTORS.md",
  "DESIGN.md",
  "icons.yaml",
  "index.html",
  "LICENSE",
  "package-lock.json",
  "package.json",
  "privacy.html",
  "README.md",
  "SECURITY.md",
  "settings.html",
  "THIRD-PARTY-NOTICES.md",
  "TRADEMARKS.md",
  "tsconfig.json",
  "tos.html",
  "trademarks.html",
  "vite.config.ts",
  "vitest.config.ts",
];

fs.rmSync(sourceDir, { recursive: true, force: true });
fs.mkdirSync(sourceDir, { recursive: true });
for (const directory of sourceDirectories) {
  fs.cpSync(path.join(root, directory), path.join(sourceDir, directory), { recursive: true });
}
for (const file of sourceFiles) {
  fs.copyFileSync(path.join(root, file), path.join(sourceDir, file));
}

const sourceZip = new AdmZip();
for (const entry of fs.readdirSync(sourceDir, { recursive: true })) {
  const abs = path.join(sourceDir, entry);
  if (fs.statSync(abs).isDirectory() || entry.includes("__MACOSX")) continue;
  const dir = path.dirname(entry).replace(/\\/g, "/");
  sourceZip.addLocalFile(abs, dir === "." ? "" : dir);
}
const sourceZipPath = path.join(root, `atrium-${manifest.version}-source.zip`);
sourceZip.writeZip(sourceZipPath);
console.log(`\u2713 Prepared Firefox source → ${path.basename(sourceDir)}/ and ${path.basename(sourceZipPath)}`);
