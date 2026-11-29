// Runs with "db:setup" on the host: a zip created on Windows extracts with
// world-writable permissions. Sets folders to 755 and files to 644.
import { chmodSync, lstatSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP = new Set(["node_modules", "tmp"]);
let changed = 0;

function fix(path, isRoot = false) {
  const info = lstatSync(path);
  if (info.isSymbolicLink()) return;
  const mode = info.isDirectory() ? 0o755 : 0o644;
  if ((info.mode & 0o777) !== mode) {
    chmodSync(path, mode);
    changed++;
  }
  if (!info.isDirectory()) return;
  for (const name of readdirSync(path)) {
    // Only the packages installed in the root are skipped, not .next/node_modules
    if (isRoot && SKIP.has(name)) continue;
    fix(join(path, name));
  }
}

if (process.platform !== "win32") {
  // The host may start scripts from another folder, so use this file's location
  fix(fileURLToPath(new URL("..", import.meta.url)), true);
  console.log(`Permissions corrected: ${changed}`);
}
