#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const readline = require('readline');

function question(prompt) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(prompt, (ans) => { rl.close(); resolve(ans); }));
}

async function main() {
  const arg = process.argv.slice(2).find((a) => a.startsWith('--root='));
  const auto = process.argv.includes('--auto');
  const root = arg ? arg.split('=')[1] : (process.env.NAVIGATION_DATA_ROOT || path.join(process.cwd(), 'src'));
  const dataDir = path.join(root, 'data');
  const nodesPath = path.join(dataDir, 'nodes.json');
  const floorsPath = path.join(dataDir, 'floors.json');

  if (!fs.existsSync(nodesPath)) {
    console.error('nodes.json not found:', nodesPath);
    process.exit(1);
  }
  if (!fs.existsSync(floorsPath)) {
    console.error('floors.json not found:', floorsPath);
    process.exit(1);
  }

  const nodes = JSON.parse(fs.readFileSync(nodesPath, 'utf8'));
  const floors = JSON.parse(fs.readFileSync(floorsPath, 'utf8'));
  const missing = nodes.filter((n) => !(n.position && n.position.x_m != null && n.position.y_m != null));
  if (missing.length === 0) {
    console.log('No missing node positions found.');
    return;
  }

  console.log(`Found ${missing.length} nodes with missing positions.`);

  // backup
  const bakPath = nodesPath + '.' + Date.now() + '.bak';
  fs.copyFileSync(nodesPath, bakPath);
  console.log('Backup created:', bakPath);

  if (auto) {
    // group by floor and distribute evenly
    const byFloor = new Map();
    for (const n of missing) {
      const list = byFloor.get(n.floor_id) || [];
      list.push(n);
      byFloor.set(n.floor_id, list);
    }
    for (const [floorId, list] of byFloor.entries()) {
      const floor = floors.find((f) => f.id === floorId) || { width_m: 30, height_m: 25 };
      const width = floor.width_m || 30;
      const height = floor.height_m || 25;
      for (let i = 0; i < list.length; i++) {
        const n = list[i];
        const x = list.length === 1 ? Math.round(width / 2) : Math.round((0.1 * width) + (i / (list.length - 1)) * (0.8 * width));
        const y = Math.round(height / 2 + (i % 2 === 0 ? -2 : 2));
        n.position = { x_m: x, y_m: y };
        console.log(`Auto-filled ${n.id} -> x=${x} y=${y} (floor ${floorId})`);
      }
    }
  } else {
    for (const n of missing) {
      const ans = await question(`Enter x y for ${n.id} (${n.floor_id}) or leave blank to skip: `);
      if (!ans.trim()) {
        console.log('Skipped', n.id);
        continue;
      }
      const parts = ans.split(/[ ,]+/).map((s) => Number(s.trim())).filter((v) => !Number.isNaN(v));
      if (parts.length < 2) {
        console.log('Invalid input, skipping', n.id);
        continue;
      }
      n.position = { x_m: Math.round(parts[0]), y_m: Math.round(parts[1]) };
      console.log(`Set ${n.id} -> x=${n.position.x_m} y=${n.position.y_m}`);
    }
  }

  fs.writeFileSync(nodesPath, JSON.stringify(nodes, null, 2), 'utf8');
  console.log('Updated nodes written to', nodesPath);
}

main().catch((err) => { console.error(err); process.exit(1); });
