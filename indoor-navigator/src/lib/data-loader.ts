import { promises as fs } from "node:fs";
import path from "node:path";
import type { NavigationData } from "@/types/navigation";

const sourceRoot = process.env.NAVIGATION_DATA_ROOT ? process.env.NAVIGATION_DATA_ROOT : null;
const bundledRoot = path.join(process.cwd(), "src");
const files = ["buildings", "floors", "nodes", "edges", "connectors", "destinations", "qr_checkpoints"] as const;

function parseCsv(text: string): unknown[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((header) => header.trim());
  return lines.slice(1).map((line) => Object.fromEntries(line.split(",").map((value, index) => [headers[index], value.trim()])));
}

async function readData<T>(name: string, root: string): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(path.join(root, "data", `${name}.json`), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return parseCsv(await fs.readFile(path.join(root, "data", `${name}.csv`), "utf8")) as T;
  }
}

export async function loadNavigationData(): Promise<NavigationData> {
  const root = sourceRoot && (await fs.stat(path.join(sourceRoot, "data")).catch(() => null)) ? sourceRoot : bundledRoot;
  const sourceLabel = root === sourceRoot ? `external source ${root}` : "bundled src/data";
  console.log(`Loading navigation data from ${sourceLabel}`);

  const [buildings, floors, nodes, edges, connectors, destinations, qr_checkpoints, map] = await Promise.all([
    ...files.map((file) => readData<unknown>(file, root)),
    readData<NavigationData["map"]>("map", root)
  ]);
  return { buildings, floors, nodes, edges, connectors, destinations, qr_checkpoints, map } as NavigationData;
}
