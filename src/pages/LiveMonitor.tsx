import { useEffect, useState, useRef } from "react";
import { fetchAttendanceByDate, getTodayDate, formatRecords, formatTime12h, type AttendanceRecord } from "@/lib/firebase";
import { Radio } from "lucide-react";

export default function LiveMonitor() {
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [latestScan, setLatestScan] = useState<(AttendanceRecord & { id: string }) | null>(null);
  const [flash, setFlash] = useState(false);
  const prevCountRef = useRef(0);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAttendanceByDate(getTodayDate());
        const recs = formatRecords(data).sort((a, b) => b.time.localeCompare(a.time));
        if (recs.length > prevCountRef.current && prevCountRef.current > 0) {
          setLatestScan(recs[0]);
          setFlash(true);
          setTimeout(() => setFlash(false), 2000);
        } else if (recs.length > 0 && !latestScan) {
          setLatestScan(recs[0]);
        }
        prevCountRef.current = recs.length;
        setRecords(recs.slice(0, 20));
      } catch (e) {
        console.error(e);
      }
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      {/* Live indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-2">
          <Radio className="h-4 w-4 animate-pulse text-destructive" />
          <span className="text-sm font-bold text-destructive">بث مباشر</span>
        </div>
        <span className="text-sm text-muted-foreground">يتم التحديث كل ٥ ثوانٍ</span>
      </div>

      {/* Latest scan highlight */}
      {latestScan && (
        <div className={`card-shadow rounded-lg border-2 p-8 transition-all duration-500 ${flash ? "border-success bg-success/5 scale-[1.02]" : "border-border bg-card"}`}>
          <div className="mb-3 flex items-center gap-2">
            <span className="text-2xl">✔</span>
            <span className="text-lg font-bold text-success">تم تسجيل حضور الطالب</span>
          </div>
          <div className="flex items-center gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
              {latestScan.name.charAt(0)}
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold text-foreground">{latestScan.name}</p>
              <p className="text-base text-muted-foreground">الفصل {latestScan.class}</p>
              <p className="text-base text-muted-foreground">{formatTime12h(latestScan.time)}</p>
              {latestScan.parentPhone && (
                <p className="text-sm text-muted-foreground" dir="ltr">{latestScan.parentPhone}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent scans feed */}
      <div className="card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 text-lg font-bold text-foreground">آخر التسجيلات</h3>
        <div className="space-y-3">
          {records.map((r, i) => (
            <div
              key={r.id + r.time}
              className="flex items-center gap-4 rounded-lg border border-border/50 p-4 transition-all hover:bg-muted/30"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {r.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.class}</p>
              </div>
              <span className="text-sm font-medium text-muted-foreground">{formatTime12h(r.time)}</span>
              <span className="text-lg text-success">✔</span>
            </div>
          ))}
          {records.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">لا توجد تسجيلات اليوم بعد</p>
          )}
        </div>
      </div>
    </div>
  );
}
