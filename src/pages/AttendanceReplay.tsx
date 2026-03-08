import { useEffect, useState, useRef } from "react";
import { fetchAttendanceByDate, getTodayDate, formatRecords, formatTime12h, type AttendanceRecord } from "@/lib/firebase";
import { Play, Pause, SkipForward, RotateCcw } from "lucide-react";

export default function AttendanceReplay() {
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(getTodayDate());
  const [visibleCount, setVisibleCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setLoading(true);
    setVisibleCount(0);
    setPlaying(false);
    fetchAttendanceByDate(date)
      .then(data => setRecords(formatRecords(data).sort((a, b) => a.time.localeCompare(b.time))))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [date]);

  useEffect(() => {
    if (playing && visibleCount < records.length) {
      intervalRef.current = setInterval(() => {
        setVisibleCount(prev => {
          if (prev >= records.length) {
            setPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 800);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [playing, records.length, visibleCount]);

  const reset = () => { setVisibleCount(0); setPlaying(false); };
  const skipToEnd = () => { setVisibleCount(records.length); setPlaying(false); };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-bold text-foreground">🎬 إعادة تشغيل الحضور</h3>
          <div className="flex items-center gap-3">
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            <div className="flex items-center gap-1 rounded-lg border border-border p-1">
              <button onClick={() => setPlaying(!playing)} className="rounded-md p-2 transition-colors hover:bg-muted" disabled={visibleCount >= records.length}>
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button onClick={skipToEnd} className="rounded-md p-2 transition-colors hover:bg-muted"><SkipForward className="h-4 w-4" /></button>
              <button onClick={reset} className="rounded-md p-2 transition-colors hover:bg-muted"><RotateCcw className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        <div className="mb-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${records.length > 0 ? (visibleCount / records.length) * 100 : 0}%` }} />
          </div>
          <span className="text-sm font-medium text-muted-foreground">{visibleCount} / {records.length}</span>
        </div>

        <div className="space-y-2">
          {records.slice(0, visibleCount).map((r, i) => (
            <div key={r.id} className="flex items-center gap-4 rounded-lg border border-border/50 p-3 animate-fade-up" style={{ animationDelay: "0ms" }}>
              <span className="text-lg text-success">✔</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{r.name.charAt(0)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.class}</p>
              </div>
              <span className="text-sm font-medium text-muted-foreground">{formatTime12h(r.time)}</span>
            </div>
          ))}
          {records.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا توجد تسجيلات لهذا اليوم</p>}
        </div>
      </div>
    </div>
  );
}
