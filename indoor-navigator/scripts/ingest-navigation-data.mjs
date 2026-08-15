import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = process.env.NAVIGATION_DATA_ROOT ?? "D:\\Map Project\\t-build-navigation-data";
const targetRoot = path.join(projectRoot, "src", "data");
const names = ["buildings", "floors", "nodes", "edges", "connectors", "destinations", "qr_checkpoints", "map"];
const parseCsv = (text) => {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((header) => header.trim());
  return lines.slice(1).map((line) => Object.fromEntries(line.split(",").map((value, index) => [headers[index], value.trim()])));
};
if (await access(path.join(sourceRoot, "data")).catch(() => false) === false) {
  console.log(`Source directory not found: ${sourceRoot}. Keeping bundled data snapshot.`);
  process.exit(0);
}
await mkdir(targetRoot, { recursive: true });
for (const name of names) {
  const jsonSource = path.join(sourceRoot, "data", `${name}.json`);
  const csvSource = path.join(sourceRoot, "data", `${name}.csv`);
  const source = await readFile(jsonSource, "utf8").catch(() => readFile(csvSource, "utf8"));
  const target = path.join(targetRoot, `${name}.json`);
  const raw = await source;
  const parsed = raw.trim().startsWith("{") || raw.trim().startsWith("[") ? JSON.parse(raw) : parseCsv(raw);
  const encoded = `${JSON.stringify(parsed, null, 2)}\n`;
  const existing = await readFile(target, "utf8").catch(() => null);
  if (!existing || JSON.stringify(JSON.parse(existing)) !== JSON.stringify(parsed)) await writeFile(target, encoded, "utf8");
}
const svgDir = path.join(projectRoot, "public", "assets", "maps", "svg");
await mkdir(svgDir, { recursive: true });
console.log(`Ingested ${names.length} data files from ${sourceRoot}`);
