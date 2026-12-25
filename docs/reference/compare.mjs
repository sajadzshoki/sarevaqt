/**
 * Compares two baseline directories (or a directory against another) PNG by PNG
 * and reports differing pixels per file. Exits 1 if any file differs.
 *
 *   node compare.mjs <dirA> <dirB>
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";

const [dirA, dirB] = process.argv.slice(2);
if (!dirA || !dirB) {
  console.error("usage: node compare.mjs <dirA> <dirB>");
  process.exit(2);
}

let failed = false;
for (const name of readdirSync(dirA).filter((f) => f.endsWith(".png")).sort()) {
  const a = PNG.sync.read(readFileSync(path.join(dirA, name)));
  const bPath = path.join(dirB, name);
  let line;
  try {
    const b = PNG.sync.read(readFileSync(bPath));
    if (a.width !== b.width || a.height !== b.height) {
      line = `✗ ${name}: size ${a.width}×${a.height} vs ${b.width}×${b.height}`;
      failed = true;
    } else {
      let diff = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        if (
          a.data[i] !== b.data[i] ||
          a.data[i + 1] !== b.data[i + 1] ||
          a.data[i + 2] !== b.data[i + 2]
        ) {
          diff += 1;
        }
      }
      const pct = ((diff / (a.width * a.height)) * 100).toFixed(4);
      if (diff > 0) failed = true;
      line = `${diff === 0 ? "✓" : "✗"} ${name}: ${diff} px differ (${pct}%)`;
    }
  } catch {
    line = `✗ ${name}: missing in ${dirB}`;
    failed = true;
  }
  console.log(line);
}
process.exit(failed ? 1 : 0);
