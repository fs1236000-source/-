// 엑셀 내보내기 유틸. exceljs로 워크북을 만들어 버퍼로 반환.
import ExcelJS from "exceljs";

export async function buildExcel(
  sheetName: string,
  headers: string[],
  rows: (string | number | null)[][]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  rows.forEach((r) => sheet.addRow(r));
  sheet.columns.forEach((col) => {
    col.width = 18;
  });
  const buf = await workbook.xlsx.writeBuffer();
  return Buffer.from(buf);
}
