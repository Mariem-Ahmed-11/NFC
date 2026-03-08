import { useEffect, useState, useMemo } from "react";
import { fetchAllAttendance, SCHOOL_STRUCTURE, TOTAL_STUDENTS, TOTAL_CLASSES, type AttendanceRecord } from "@/lib/firebase";
import { TrendingUp, Calendar, Users, BarChart3, Trophy, School } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import StatCard from "@/components/StatCard";

const CLASS_COLORS = ["#4f6ef7", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#06b6d4", "#ec4899"];

export default function Analytics() {
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAttendance().then(setAllData).catch(console.error).finally(() => setLoading(false));
  }, []);

  const barData = useMemo(() => {
    const days: { date: string; count: number; full: string }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const label = d.toLocaleDateString("ar-SA", { day: "numeric", month: "short" });
      const count = allData[key] ? Object.keys(allData[key]).length : 0;
      days.push({ date: label, count, full: key });
    }
    return days;
  }, [allData]);

  const maxCount = Math.max(...barData.map((d) => d.count), 1);

  const stats = useMemo(() => {
    const counts = barData.map((d) => d.count).filter((c) => c > 0);
    const weeklyAvg = counts.length > 0 ? Math.round(counts.reduce((a, b) => a + b, 0) / Math.min(counts.length, 7)) : 0;
    const highestDay = barData.reduce((a, b) => (b.count > a.count ? b : a), barData[0]);
    const recordedDays = counts.length;
    const allStudents = new Set<string>();
    Object.values(allData).forEach((day) => Object.keys(day).forEach((id) => allStudents.add(id)));
    return { weeklyAvg, highestDay: highestDay?.date || "--", recordedDays, totalStudents: allStudents.size };
  }, [barData, allData]);

  // Student leaderboard
  const leaderboard = useMemo(() => {
    const studentDays: Record<string, { name: string; count: number }> = {};
    const totalDays = Object.keys(allData).length || 1;
    Object.values(allData).forEach((day) => {
      Object.entries(day).forEach(([id, rec]) => {
        if (!studentDays[id]) studentDays[id] = { name: rec.name, count: 0 };
        studentDays[id].count++;
      });
    });
    return Object.entries(studentDays)
      .map(([id, { name, count }]) => ({ id, name, percentage: Math.round((count / totalDays) * 100) }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 5);
  }, [allData]);

  // Class ranking
  const classRanking = useMemo(() => {
    const classStudentDays: Record<string, number> = {};
    const classStudents: Record<string, Set<string>> = {};
    const totalDays = Object.keys(allData).length || 1;
    Object.values(allData).forEach((day) => {
      Object.entries(day).forEach(([id, rec]) => {
        classStudentDays[rec.class] = (classStudentDays[rec.class] || 0) + 1;
        if (!classStudents[rec.class]) classStudents[rec.class] = new Set();
        classStudents[rec.class].add(id);
      });
    });
    return Object.entries(classStudentDays)
      .map(([cls, days]) => {
        const students = classStudents[cls]?.size || 1;
        return { name: cls, percentage: Math.round((days / (students * totalDays)) * 100) };
      })
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 6);
  }, [allData]);

  // Heatmap for current month
  const heatmapData = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const days: { day: number; count: number; level: number }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const count = allData[key] ? Object.keys(allData[key]).length : 0;
      const level = count === 0 ? 0 : count < 10 ? 1 : count < 25 ? 2 : count < 40 ? 3 : 4;
      days.push({ day: d, count, level });
    }
    return { days, firstDayOfWeek, monthName: now.toLocaleDateString("ar-SA", { month: "long", year: "numeric" }) };
  }, [allData]);

  const heatColors = ["hsl(220,20%,95%)", "#fde68a", "#fbbf24", "#34d399", "#10b981"];
  const medals = ["🏆", "🥈", "🥉", "4.", "5."];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="animate-fade-up"><StatCard icon={TrendingUp} label="المعدل الأسبوعي" value={stats.weeklyAvg} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Calendar} label="أعلى يوم حضور" value={stats.highestDay} color="#10b981" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={BarChart3} label="أيام مسجلة" value={stats.recordedDays} color="#f59e0b" /></div>
        <div className="animate-fade-up-delay-3"><StatCard icon={Users} label="إجمالي الطلاب" value={stats.totalStudents} color="#8b5cf6" /></div>
      </div>

      {/* 14-day bar chart */}
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 text-lg font-bold text-foreground">حضور آخر ١٤ يوم</h3>
        <ResponsiveContainer width="100%" height={340}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,20%,90%)" />
            <XAxis dataKey="date" tick={{ fontFamily: "Cairo", fontSize: 11 }} />
            <YAxis tick={{ fontFamily: "Cairo", fontSize: 12 }} />
            <Tooltip contentStyle={{ fontFamily: "Cairo", direction: "rtl" }} />
            <Bar dataKey="count" radius={[8, 8, 0, 0]} name="عدد الحضور">
              {barData.map((entry, i) => (
                <Cell key={i} fill={entry.count === maxCount ? "#4f6ef7" : "#c7d2fe"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Student Leaderboard */}
        <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
            <Trophy className="h-5 w-5 text-warning" /> أفضل الطلاب التزاماً
          </h3>
          <div className="space-y-3">
            {leaderboard.map((s, i) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-border/50 p-3 transition-colors hover:bg-muted/30">
                <div className="flex items-center gap-3">
                  <span className="text-lg">{medals[i]}</span>
                  <div>
                    <p className="text-sm font-medium text-foreground">{s.name}</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-primary">{s.percentage}%</span>
              </div>
            ))}
            {leaderboard.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">لا توجد بيانات</p>}
          </div>
        </div>

        {/* Class Ranking */}
        <div className="animate-fade-up-delay-1 card-shadow rounded-lg bg-card p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
            <School className="h-5 w-5 text-primary" /> أفضل الفصول التزاماً
          </h3>
          <div className="space-y-3">
            {classRanking.map((c, i) => (
              <div key={c.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{c.name}</span>
                  <span className="font-bold text-primary">{c.percentage}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${c.percentage}%`, backgroundColor: CLASS_COLORS[i % CLASS_COLORS.length] }} />
                </div>
              </div>
            ))}
            {classRanking.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">لا توجد بيانات</p>}
          </div>
        </div>

        {/* School Structure */}
        <div className="animate-fade-up-delay-2 card-shadow rounded-lg bg-card p-6">
          <h3 className="mb-4 text-lg font-bold text-foreground">هيكل المدرسة</h3>
          <div className="space-y-4">
            {SCHOOL_STRUCTURE.grades.map((grade) => (
              <div key={grade.name} className="rounded-lg border border-border/50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold text-foreground">{grade.name}</span>
                  <span className="text-sm text-muted-foreground">{grade.classes.length} فصول</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {grade.classes.map((cls) => (
                    <span key={cls} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{cls}</span>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-lg bg-primary/5 p-3">
              <span className="text-sm font-medium text-foreground">إجمالي الفصول</span>
              <span className="text-lg font-bold text-primary">{TOTAL_CLASSES}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Heatmap */}
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 text-lg font-bold text-foreground">خريطة الحضور — {heatmapData.monthName}</h3>
        <div className="grid grid-cols-7 gap-2">
          {["أحد", "اثن", "ثلا", "أربع", "خمي", "جمع", "سبت"].map((d) => (
            <div key={d} className="text-center text-xs font-medium text-muted-foreground">{d}</div>
          ))}
          {Array.from({ length: heatmapData.firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {heatmapData.days.map((d) => (
            <div
              key={d.day}
              title={`يوم ${d.day}: ${d.count} طالب`}
              className="flex h-10 items-center justify-center rounded-lg text-xs font-medium transition-transform hover:scale-110"
              style={{ backgroundColor: heatColors[d.level], color: d.level >= 3 ? "white" : "inherit" }}
            >
              {d.day}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <span>أقل</span>
          {heatColors.map((c, i) => (
            <div key={i} className="h-4 w-4 rounded" style={{ backgroundColor: c }} />
          ))}
          <span>أكثر</span>
        </div>
      </div>
    </div>
  );
}
