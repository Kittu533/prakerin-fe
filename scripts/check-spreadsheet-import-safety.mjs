import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const utilityPath = join(root, "app", "utils", "spreadsheet-import.ts");
const importCallSites = [
  join(root, "app", "components", "master", "MassDataUpload.vue"),
  join(root, "app", "composables", "api", "use-academic.ts"),
];

if (!existsSync(utilityPath)) {
  throw new Error("spreadsheet import safety helper is missing");
}

const utility = readFileSync(utilityPath, "utf8");
for (const marker of [
  "MAX_SPREADSHEET_FILE_SIZE",
  "MAX_SPREADSHEET_SHEETS",
  "MAX_SPREADSHEET_ROWS",
  "MAX_SPREADSHEET_COLUMNS",
  "sheetRows",
  "parseSpreadsheetFile",
]) {
  if (!utility.includes(marker)) {
    throw new Error(`spreadsheet helper is missing ${marker}`);
  }
}

for (const path of importCallSites) {
  const source = readFileSync(path, "utf8");
  if (/XLSX\.read\s*\(/.test(source)) {
    throw new Error(`${path} still parses untrusted workbooks directly`);
  }
  if (!source.includes("parseSpreadsheetFile")) {
    throw new Error(`${path} does not use parseSpreadsheetFile`);
  }
}

console.log("spreadsheet import safety check passed");
