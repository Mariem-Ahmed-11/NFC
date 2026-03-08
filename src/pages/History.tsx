import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchAttendanceByDate, formatRecords, formatTime12h, type AttendanceRecord } from "@/lib/firebase";
import { CalendarDays, Download } from "lucide-react";
import { exportToCSV, exportToExcel } from "@/lib/export";

export default function History() {
  const navigate = useNavigate();
  const [date, setDate] = useState("");
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleFetch = async () => {
    if (!date) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await fetchAttendanceByDate(date);
      setRecords(formatRecords(data));
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="animate-fade-up card-shadow flex flex-wrap items-end gap-4 rounded-lg bg-card p-6">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-foreground">اختر التاريخ</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-lg border border-border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        </div>
        <button onClick={handleFetch} disabled={!date || loading} className="flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50">
          <CalendarDays className="h-4 w-4" /> عرض السجل
        </button>
        {records.length > 0 && (
          <>
            <button onClick={() => exportToCSV(records, `attendance-${date}`)} className="flex h-11 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted">
              <Download className="h-4 w-4" /> CSV
            </button>
            <button onClick={() => exportToExcel(records, `attendance-${date}`)} className="flex h-11 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted">
              <Download className="h-4 w-4" /> Excel
            </button>
          </>
        )}
      </div>

      {loading && (
        <div className="flex h-32 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      )}

      {!loading && searched && (
        <div className="animate-fade-up-delay-1 card-shadow rounded-lg bg-card p-6">
          <h3 className="mb-4 text-lg font-bold text-foreground">
            سجل يوم {date}
            <span className="mr-2 text-sm font-normal text-muted-foreground">({records.length} طالب)</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-3 pr-4 text-right font-medium">اسم الطالب</th>
                  <th className="py-3 text-right font-medium">الفصل</th>
                  <th className="py-3 text-right font-medium">وقت الحضور</th>
                  <th className="py-3 text-right font-medium">هاتف ولي الأمر</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-border/50 transition-colors hover:bg-muted/30 cursor-pointer" onClick={() => navigate(`/student/${r.id}`)}>
                    <td className="py-3 pr-4 font-medium text-primary hover:underline">{r.name}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{r.class}</span>
                    </td>
                    <td className="py-3 text-muted-foreground">{formatTime12h(r.time)}</td>
                    <td className="py-3 text-muted-foreground" dir="ltr">{r.parentPhone}</td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">لا توجد بيانات لهذا اليوم</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
