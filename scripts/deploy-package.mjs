// Builds myonlineresume-cpanel.zip for the Linux host.
// Usage: npm run deploy:package
//
// node_modules is left out: the host installs it ("Run NPM Install"), because
// packages such as sharp contain binaries for the machine they are installed on.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "cpanel-deploy";
const ZIP = "myonlineresume-cpanel.zip";
const STANDALONE = join(".next", "standalone");
const npm = (args, cwd) => execFileSync("npm", args, { cwd, stdio: "inherit", shell: true });

npm(["run", "build"], ".");
rmSync(OUT, { recursive: true, force: true });
rmSync(ZIP, { force: true });
mkdirSync(join(OUT, ".next"), { recursive: true });

cpSync(join(STANDALONE, "server.js"), join(OUT, "server.js"));
for (const entry of readdirSync(join(STANDALONE, ".next"))) {
  if (entry === "node_modules") continue;
  cpSync(join(STANDALONE, ".next", entry), join(OUT, ".next", entry), { recursive: true });
}
cpSync(join(".next", "static"), join(OUT, ".next", "static"), { recursive: true });
cpSync("assets", join(OUT, "assets"), { recursive: true });
if (existsSync("public")) cpSync("public", join(OUT, "public"), { recursive: true });

// The build refers to external packages through links such as "pg-587764f7",
// which point to this computer. Replace them with small portable modules.
const links = join(STANDALONE, ".next", "node_modules");
for (const link of existsSync(links) ? readdirSync(links) : []) {
  const name = link.replace(/-[0-9a-f]{16}$/, "");
  if (name === link || link.startsWith("@")) throw new Error(`Unexpected external package: ${link}`);
  const dir = join(OUT, ".next", "node_modules", link);
  mkdirSync(dir, { recursive: true });
  const target = JSON.stringify(name);
  const hasDefault = "default" in (await import(name));
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: link, exports: { import: "./index.mjs", default: "./index.cjs" } })
  );
  writeFileSync(join(dir, "index.cjs"), `module.exports = require(${target});\n`);
  writeFileSync(
    join(dir, "index.mjs"),
    `export * from ${target};\n${hasDefault ? `export { default } from ${target};\n` : ""}`
  );
}

// Maintenance commands for the host
for (const file of ["scripts/setup-db.mjs", "scripts/check-mail.mjs", "scripts/fix-permissions.mjs", "DB/COMPLETE_DEPLOYMENT_SCRIPT.sql"]) {
  cpSync(file, join(OUT, file));
}

// Only what the server needs, with the versions from the lockfile
const { name, version, scripts, dependencies, engines } = JSON.parse(readFileSync("package.json", "utf8"));
const runtime = Object.fromEntries(Object.entries(dependencies).filter(([d]) => !d.startsWith("@types/")));
writeFileSync(
  join(OUT, "package.json"),
  JSON.stringify({
      name,
      version,
      private: true,
      scripts: {
        "db:setup": scripts["db:setup"],
        "mail:check": scripts["mail:check"],
      },
      dependencies: runtime,
      engines,
    }, null, 2)
);
cpSync("package-lock.json", join(OUT, "package-lock.json"));
npm(["install", "--package-lock-only", "--no-audit", "--no-fund"], OUT);

const secrets = readdirSync(OUT, { recursive: true }).filter((f) => /(^|[\\/])\.?env(\.|$)/.test(String(f)));
if (secrets.length > 0) throw new Error(`Refusing to package environment files: ${secrets.join(", ")}`);

// The API documentation must never reach the real server
const docs = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((entry) => {
  const file = join(entry.parentPath, entry.name);
  if (/swagger|openapi|api-docs/i.test(file)) return true;
  return entry.isFile() && /swagger-ui|SwaggerUIBundle|openApiDocument|\/api-docs/.test(readFileSync(file, "latin1"));
});
if (docs.length > 0) {
  throw new Error(`Refusing to package API documentation: ${docs.map((d) => join(d.parentPath, d.name)).join(", ")}`);
}

// bsdtar writes forward slashes, which Linux needs
const tar = process.platform === "win32" ? join(process.env.SystemRoot, "System32", "tar.exe") : "bsdtar";
execFileSync(tar, ["-a", "-c", "-f", join("..", ZIP), ...readdirSync(OUT)], {
  cwd: OUT,
  stdio: "inherit",
});
console.log(`Created ${ZIP}`);
