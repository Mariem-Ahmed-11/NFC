import { useEffect, useState, useRef } from "react";
import { fetchAttendanceByDate, getTodayDate, formatRecords, formatTime12h, type AttendanceRecord } from "@/lib/firebase";
import { GraduationCap } from "lucide-react";

export default function LiveScreen() {
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [latestScan, setLatestScan] = useState<(AttendanceRecord & { id: string }) | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const prevCountRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Create beep sound using Web Audio API
    audioRef.current = null;
  }, []);

  const playBeep = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      gain.gain.value = 0.3;
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) { /* ignore audio errors */ }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAttendanceByDate(getTodayDate());
        const recs = formatRecords(data).sort((a, b) => b.time.localeCompare(a.time));
        if (recs.length > prevCountRef.current && prevCountRef.current > 0) {
          setLatestScan(recs[0]);
          setShowWelcome(true);
          playBeep();
          setTimeout(() => setShowWelcome(false), 4000);
        } else if (recs.length > 0 && !latestScan) {
          setLatestScan(recs[0]);
        }
        prevCountRef.current = recs.length;
        setRecords(recs.slice(0, 15));
      } catch (e) { console.error(e); }
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col bg-background p-8" style={{ direction: "rtl" }}>
      {/* NFC Welcome Overlay */}
      {showWelcome && latestScan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md animate-fade-in">
          <div className="text-center space-y-6 animate-scale-in">
            <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-success/20 ring-4 ring-success/40 animate-pulse">
              <span className="text-6xl">✔</span>
            </div>
            <div className="nfc-glow rounded-2xl bg-card p-10 card-shadow">
              <p className="text-2xl font-bold text-success mb-2">مرحباً بك!</p>
              <p className="text-4xl font-bold text-foreground mb-2">{latestScan.name}</p>
              <p className="text-xl text-muted-foreground">الفصل {latestScan.class}</p>
              <p className="text-lg text-muted-foreground mt-2">{formatTime12h(latestScan.time)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">نظام الحضور المدرسي</h1>
            <p className="text-lg text-muted-foreground">شاشة العرض المباشر</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-success" />
          <span className="text-lg font-bold text-success">بث مباشر</span>
          <span className="text-lg text-muted-foreground">— {new Date().toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
        </div>
      </div>

      {/* Scans list */}
      <div className="flex-1 space-y-4 overflow-hidden">
        {records.map((r, i) => (
          <div
            key={r.id + r.time}
            className="flex items-center gap-6 rounded-xl bg-card p-6 card-shadow animate-fade-up"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <span className="text-3xl text-success">✔</span>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
              {r.name.charAt(0)}
            </div>
            <div className="flex-1">
              <p className="text-xl font-bold text-foreground">{r.name}</p>
              <p className="text-base text-muted-foreground">الفصل {r.class}</p>
            </div>
            <span className="text-xl font-semibold text-muted-foreground">{formatTime12h(r.time)}</span>
          </div>
        ))}
        {records.length === 0 && (
          <div className="flex h-64 items-center justify-center">
            <p className="text-xl text-muted-foreground">في انتظار تسجيل الحضور...</p>
          </div>
        )}
      </div>

      <div className="mt-4 text-center text-sm text-muted-foreground">
        إجمالي الحضور اليوم: <span className="font-bold text-primary">{records.length}</span> طالب
      </div>
    </div>
  );
}
