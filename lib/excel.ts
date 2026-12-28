import type { Row } from "./schedule";

/** Writes each list of records to its own sheet and downloads the workbook. */
export async function exportExcel(fileName: string, sheets: [string, Row[]][]) {
  const write = (await import("write-excel-file/browser")).default;
  const book = sheets.filter(([, rows]) => rows.length).map(([sheet, rows]) => {
    const columns = Object.keys(rows[0]);
    return {
      sheet,
      data: [
        columns.map((c) => ({ value: c, type: String, fontWeight: "bold" as const })),
        ...rows.map((r) => columns.map((c) => ({ value: String(r[c] ?? ""), type: String }))),
      ],
    };
  });
  await write(book).toFile(fileName);
}
