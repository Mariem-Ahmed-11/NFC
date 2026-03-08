const BASE_URL = "https://test-nfc-reader-default-rtdb.europe-west1.firebasedatabase.app";
const AUTH_TOKEN = "NML6FCc6NPjihUaXEAFoVVAxGuX76W9O2GyfMUBC";

export interface AttendanceRecord {
  name: string;
  class: string;
  parentPhone: string;
  time: string;
  date: string;
}

export type DayAttendance = Record<string, AttendanceRecord>;

export async function fetchAttendanceByDate(date: string): Promise<DayAttendance> {
  const res = await fetch(`${BASE_URL}/attendance/${date}.json?auth=${AUTH_TOKEN}`);
  if (!res.ok) throw new Error("فشل في جلب البيانات");
  const data = await res.json();
  return data || {};
}

export async function fetchAllAttendance(): Promise<Record<string, DayAttendance>> {
  const res = await fetch(`${BASE_URL}/attendance.json?auth=${AUTH_TOKEN}`);
  if (!res.ok) throw new Error("فشل في جلب البيانات");
  const data = await res.json();
  return data || {};
}

export function getTodayDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatRecords(data: DayAttendance): (AttendanceRecord & { id: string })[] {
  return Object.entries(data).map(([id, record]) => ({ id, ...record }));
}

/** Convert 24h time string (e.g. "21:37") to 12h AM/PM format (e.g. "09:37 PM") */
export function formatTime12h(time: string): string {
  if (!time || !time.includes(":")) return time;
  const parts = time.split(":");
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1];
  if (isNaN(hours)) return time;
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

/** School structure configuration */
export const SCHOOL_STRUCTURE = {
  grades: [
    {
      name: "الصف الأول",
      classes: ["A1", "A2", "A3", "A4", "A5", "A6"],
    },
    {
      name: "الصف الثاني",
      classes: ["B1", "B2", "B3", "B4", "B5", "B6"],
    },
    {
      name: "الصف الثالث",
      classes: ["C1", "C2", "C3", "C4", "C5", "C6"],
    },
  ],
};

export const TOTAL_STUDENTS = 420;
export const TOTAL_CLASSES = SCHOOL_STRUCTURE.grades.reduce((sum, g) => sum + g.classes.length, 0);

export function getGradeForClass(className: string): string {
  for (const grade of SCHOOL_STRUCTURE.grades) {
    if (grade.classes.includes(className)) return grade.name;
  }
  return "غير محدد";
}
