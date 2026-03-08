import { useEffect, useState, useMemo } from "react";
import { fetchAllAttendance, type AttendanceRecord } from "@/lib/firebase";
import { Trophy, Medal, Crown, Users } from "lucide-react";
import StatCard from "@/components/StatCard";

export default function Gamification() {
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAttendance().then(setAllData).catch(console.error).finally(() => setLoading(false));
  }, []);

  const totalDays = Object.keys(allData).length || 1;

  const studentRanking = useMemo(() => {
    const students: Record<string, { name: string; className: string; days: number; earlyDays: number }> = {};
    Object.values(allData).forEach(day => {
      Object.entries(day).forEach(([id, rec]) => {
        if (!students[id]) students[id] = { name: rec.name, className: rec.class, days: 0, earlyDays: 0 };
        students[id].days++;
        const h = parseInt(rec.time?.split(":")[0] || "99", 10);
        if (h < 8) students[id].earlyDays++;
      });
    });
    return Object.entries(students)
      .map(([id, s]) => ({ id, ...s, percentage: Math.round((s.days / totalDays) * 100), punctuality: Math.round((s.earlyDays / (s.days || 1)) * 100) }))
      .sort((a, b) => b.percentage - a.percentage || b.punctuality - a.punctuality);
  }, [allData, totalDays]);

  const classRanking = useMemo(() => {
    const classes: Record<string, { total: number; students: Set<string> }> = {};
    Object.values(allData).forEach(day => {
      Object.entries(day).forEach(([id, rec]) => {
        if (!classes[rec.class]) classes[rec.class] = { total: 0, students: new Set() };
        classes[rec.class].total++;
        classes[rec.class].students.add(id);
      });
    });
    return Object.entries(classes)
      .map(([name, c]) => ({ name, percentage: Math.round((c.total / (c.students.size * totalDays)) * 100), students: c.students.size }))
      .sort((a, b) => b.percentage - a.percentage);
  }, [allData, totalDays]);

  const medals = ["🏆", "🥈", "🥉"];

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="animate-fade-up"><StatCard icon={Trophy} label="الطالب الأول" value={studentRanking[0]?.name || "--"} color="#f59e0b" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Crown} label="أفضل فصل" value={classRanking[0]?.name || "--"} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={Users} label="إجمالي المتنافسين" value={studentRanking.length} color="#10b981" /></div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Student ranking */}
        <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
            <Trophy className="h-5 w-5 text-warning" /> 🏆 ترتيب الطلاب
          </h3>
          <div className="space-y-2">
            {studentRanking.slice(0, 10).map((s, i) => (
              <div key={s.id} className={`flex items-center gap-3 rounded-lg p-3 transition-all hover:bg-muted/30 ${i < 3 ? "border border-warning/30 bg-warning/5" : "border border-border/50"}`}>
                <span className="w-8 text-center text-lg">{i < 3 ? medals[i] : `${i + 1}.`}</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{s.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.className}</p>
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-primary">{s.percentage}%</p>
                  <p className="text-xs text-muted-foreground">انضباط {s.punctuality}%</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Class ranking */}
        <div className="animate-fade-up-delay-1 card-shadow rounded-lg bg-card p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
            <Medal className="h-5 w-5 text-primary" /> 🏆 ترتيب الفصول
          </h3>
          <div className="space-y-3">
            {classRanking.slice(0, 10).map((c, i) => (
              <div key={c.name} className={`rounded-lg p-3 ${i < 3 ? "border border-primary/30 bg-primary/5" : "border border-border/50"}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-center text-sm">{i < 3 ? medals[i] : `${i + 1}.`}</span>
                    <span className="font-bold text-foreground">{c.name}</span>
                  </div>
                  <span className="text-sm font-bold text-primary">{c.percentage}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${c.percentage}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{c.students} طالب</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
