import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const pagePath = path.join(rootDir, "app/pages/guru/siswa-bimbingan/[id].vue");

test("guru daily history table separates evidence from actions", async () => {
  const content = await fs.readFile(pagePath, "utf8");

  assert.match(content, /<th class="px-4 py-3">Bukti<\/th>\s*<th class="px-4 py-3">Aksi<\/th>/);
  assert.match(content, /<col class="w-\[150px\]" \/>\s*<col class="w-\[160px\]" \/>/);

  const buktiCellStart = content.indexOf('alt="Bukti selfie absensi"');
  const actionCellStart = content.indexOf('aria-label="Aksi riwayat harian"');
  assert.notEqual(buktiCellStart, -1);
  assert.notEqual(actionCellStart, -1);
  assert.ok(actionCellStart > buktiCellStart);

  const buktiCell = content.slice(buktiCellStart, actionCellStart);
  assert.equal(buktiCell.includes("openLogbookDetail"), false);
  assert.equal(buktiCell.includes("validateAbsensi"), false);
  assert.equal(buktiCell.includes("approveLogbook"), false);
  assert.equal(buktiCell.includes("openRevisionModal"), false);
});
