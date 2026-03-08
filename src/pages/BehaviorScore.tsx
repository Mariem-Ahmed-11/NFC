import { useEffect, useState, useMemo } from "react";
import { fetchAllAttendance, type AttendanceRecord } from "@/lib/firebase";
import { Star, Award, TrendingUp } from "lucide-react";
import StatCard from "@/components/StatCard";

interface StudentScore {
  id: string;
  name: string;
  className: string;
  attendanceRate: number;
  latePenalty: number;
  absencePenalty: number;
  finalScore: number;
  rating: string;
  ratingColor: string;
}

export default function BehaviorScore() {
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAttendance().then(setAllData).catch(console.error).finally(() => setLoading(false));
  }, []);

  const scores = useMemo((): StudentScore[] => {
    const totalDays = Object.keys(allData).length;
    if (totalDays < 1) return [];

    const students: Record<string, { name: string; className: string; presentDays: number; lateDays: number }> = {};

    Object.values(allData).forEach(day => {
      Object.entries(day).forEach(([id, rec]) => {
        if (!students[id]) students[id] = { name: rec.name, className: rec.class, presentDays: 0, lateDays: 0 };
        students[id].presentDays++;
        // Consider late if after 08:00
        const timeParts = rec.time?.split(":") || [];
        const hour = parseInt(timeParts[0] || "0", 10);
        if (hour >= 8) students[id].lateDays++;
      });
    });

    return Object.entries(students).map(([id, s]) => {
      const attendanceRate = Math.round((s.presentDays / totalDays) * 100);
      const absentDays = totalDays - s.presentDays;
      const latePenalty = s.lateDays * 1;
      const absencePenalty = absentDays * 3;
      const baseScore = attendanceRate;
      const finalScore = Math.max(0, Math.min(100, baseScore - latePenalty - absencePenalty));

      let rating = "ممتاز";
      let ratingColor = "text-success";
      if (finalScore < 50) { rating = "يحتاج متابعة"; ratingColor = "text-destructive"; }
      else if (finalScore < 70) { rating = "مقبول"; ratingColor = "text-warning"; }
      else if (finalScore < 85) { rating = "جيد"; ratingColor = "text-primary"; }

      return { id, name: s.name, className: s.className, attendanceRate, latePenalty, absencePenalty, finalScore, rating, ratingColor };
    }).sort((a, b) => b.finalScore - a.finalScore);
  }, [allData]);

  const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b.finalScore, 0) / scores.length) : 0;
  const excellentCount = scores.filter(s => s.finalScore >= 85).length;

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="animate-fade-up"><StatCard icon={Award} label="متوسط الدرجات" value={avgScore} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Star} label="طلاب ممتازون" value={excellentCount} color="#10b981" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={TrendingUp} label="إجمالي الطلاب" value={scores.length} color="#f59e0b" /></div>
      </div>

      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
          <Award className="h-5 w-5 text-primary" /> درجات السلوك والحضور
        </h3>
        <div className="space-y-3">
          {scores.map((s, i) => (
            <div key={s.id} className="rounded-lg border border-border/50 p-4 transition-all hover:bg-muted/30 animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{s.name.charAt(0)}</div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{s.name}</p>
                    <span className="text-xs text-muted-foreground">{s.className}</span>
                  </div>
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold text-foreground">{s.finalScore}</p>
                  <span className={`text-xs font-bold ${s.ratingColor}`}>⭐ {s.rating}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-muted p-2 text-center">
                  <p className="text-muted-foreground">نسبة الحضور</p>
                  <p className="font-bold text-foreground">{s.attendanceRate}%</p>
                </div>
                <div className="rounded-lg bg-warning/10 p-2 text-center">
                  <p className="text-muted-foreground">خصم تأخير</p>
                  <p className="font-bold text-warning">-{s.latePenalty}</p>
                </div>
                <div className="rounded-lg bg-destructive/10 p-2 text-center">
                  <p className="text-muted-foreground">خصم غياب</p>
                  <p className="font-bold text-destructive">-{s.absencePenalty}</p>
                </div>
              </div>
            </div>
          ))}
          {scores.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا توجد بيانات</p>}
        </div>
      </div>
    </div>
  );
}
