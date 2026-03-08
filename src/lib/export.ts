import * as XLSX from "xlsx";
import { formatTime12h, type AttendanceRecord } from "./firebase";

interface ExportRecord {
  id: string;
  name: string;
  class: string;
  time: string;
  date: string;
  parentPhone: string;
}

function prepareRows(records: ExportRecord[]) {
  return records.map((r) => ({
    "اسم الطالب": r.name,
    "الفصل": r.class,
    "التاريخ": r.date,
    "وقت الحضور": formatTime12h(r.time),
    "هاتف ولي الأمر": r.parentPhone,
    "الحالة": "حاضر",
  }));
}

export function exportToCSV(records: ExportRecord[], filename = "attendance") {
  const rows = prepareRows(records);
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    "\uFEFF" + headers.join(","),
    ...rows.map((r) => headers.map((h) => `"${(r as any)[h]}"`).join(",")),
  ].join("\n");
  downloadBlob(csv, `${filename}.csv`, "text/csv;charset=utf-8;");
}

export function exportToExcel(records: ExportRecord[], filename = "attendance") {
  const rows = prepareRows(records);
  if (rows.length === 0) return;
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "الحضور");
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
