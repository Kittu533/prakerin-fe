export const MAX_SPREADSHEET_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_SPREADSHEET_SHEETS = 5;
export const MAX_SPREADSHEET_ROWS = 5_000;
export const MAX_SPREADSHEET_COLUMNS = 100;

const allowedExtensions = new Set(["xlsx", "xls", "csv"]);

function validateSpreadsheetFile(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";

  if (!allowedExtensions.has(extension)) {
    throw new Error("Format file harus .xlsx, .xls, atau .csv");
  }

  if (file.size <= 0) {
    throw new Error("File spreadsheet kosong");
  }

  if (file.size > MAX_SPREADSHEET_FILE_SIZE) {
    throw new Error("Ukuran file spreadsheet maksimal 5 MB");
  }
}

export async function parseSpreadsheetFile(
  file: File,
  existingBuffer?: ArrayBuffer,
): Promise<Record<string, unknown>[]> {
  validateSpreadsheetFile(file);

  const XLSX = await import("xlsx").then((module) => module.default || module);
  const data = existingBuffer || (await file.arrayBuffer());
  const workbook = XLSX.read(data, {
    type: "array",
    dense: true,
    sheetRows: MAX_SPREADSHEET_ROWS + 1,
    cellFormula: false,
    cellHTML: false,
    cellNF: false,
    cellStyles: false,
    bookVBA: false,
    bookFiles: false,
    WTF: false,
  });

  if (workbook.SheetNames.length === 0) {
    throw new Error("Workbook tidak memiliki sheet");
  }

  if (workbook.SheetNames.length > MAX_SPREADSHEET_SHEETS) {
    throw new Error(`Workbook maksimal ${MAX_SPREADSHEET_SHEETS} sheet`);
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rangeRef = sheet?.["!ref"];
  if (!sheet || !rangeRef) return [];

  const range = XLSX.utils.decode_range(rangeRef);
  const rowCount = range.e.r - range.s.r + 1;
  const columnCount = range.e.c - range.s.c + 1;

  if (rowCount > MAX_SPREADSHEET_ROWS) {
    throw new Error(`Sheet maksimal ${MAX_SPREADSHEET_ROWS} baris`);
  }

  if (columnCount > MAX_SPREADSHEET_COLUMNS) {
    throw new Error(`Sheet maksimal ${MAX_SPREADSHEET_COLUMNS} kolom`);
  }

  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}
