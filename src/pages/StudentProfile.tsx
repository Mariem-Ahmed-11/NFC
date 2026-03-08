import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchAllAttendance, formatTime12h, getGradeForClass, type AttendanceRecord } from "@/lib/firebase";
import { ArrowRight, User, Phone, BookOpen, Calendar, TrendingUp, Clock } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import StatCard from "@/components/StatCard";

export default function StudentProfile() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAttendance().then(setAllData).catch(console.error).finally(() => setLoading(false));
  }, []);

  const studentInfo = useMemo(() => {
    if (!studentId) return null;
    let info: { name: string; class: string; parentPhone: string } | null = null;
    for (const day of Object.values(allData)) {
      if (day[studentId]) {
        info = { name: day[studentId].name, class: day[studentId].class, parentPhone: day[studentId].parentPhone };
        break;
      }
    }
    return info;
  }, [allData, studentId]);

  const attendanceStats = useMemo(() => {
    if (!studentId) return { presentDays: 0, absentDays: 0, lateDays: 0, percentage: 0, chartData: [] };
    const totalDays = Object.keys(allData).length;
    let presentDays = 0;
    let lateDays = 0;

    const chartData: { date: string; present: number }[] = [];
    const sortedDates = Object.keys(allData).sort();
    const last30 = sortedDates.slice(-30);

    last30.forEach((date) => {
      const rec = allData[date]?.[studentId];
      const isPresent = !!rec;
      if (isPresent) {
        presentDays++;
        // Consider late if after 08:00
        if (rec.time && rec.time > "08:00") lateDays++;
      }
      const d = new Date(date);
      chartData.push({
        date: d.toLocaleDateString("ar-SA", { day: "numeric", month: "short" }),
        present: isPresent ? 1 : 0,
      });
    });

    // Count in all data
    let totalPresent = 0;
    Object.values(allData).forEach((day) => {
      if (day[studentId]) totalPresent++;
    });

    const absentDays = totalDays - totalPresent;
    const percentage = totalDays > 0 ? Math.round((totalPresent / totalDays) * 100) : 0;

    return { presentDays: totalPresent, absentDays, lateDays, percentage, chartData };
  }, [allData, studentId]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!studentInfo) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4">
        <p className="text-lg text-muted-foreground">لم يتم العثور على بيانات الطالب</p>
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-primary hover:underline">
          <ArrowRight className="h-4 w-4" /> العودة
        </button>
      </div>
    );
  }

  const grade = getGradeForClass(studentInfo.class);

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowRight className="h-4 w-4" /> العودة للقائمة
      </button>

      {/* Profile header */}
      <div className="animate-fade-up card-shadow flex items-center gap-6 rounded-lg bg-card p-8">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary/10 text-3xl font-bold text-primary">
          {studentInfo.name.charAt(0)}
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-foreground">{studentInfo.name}</h2>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><User className="h-4 w-4" /> {studentId}</span>
            <span className="flex items-center gap-1"><BookOpen className="h-4 w-4" /> {studentInfo.class} — {grade}</span>
            <span className="flex items-center gap-1" dir="ltr"><Phone className="h-4 w-4" /> {studentInfo.parentPhone}</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Calendar} label="أيام الحضور" value={attendanceStats.presentDays} color="#10b981" delay="animate-fade-up" />
        <StatCard icon={Calendar} label="أيام الغياب" value={attendanceStats.absentDays} color="#f43f5e" delay="animate-fade-up-delay-1" />
        <StatCard icon={Clock} label="مرات التأخير" value={attendanceStats.lateDays} color="#f59e0b" delay="animate-fade-up-delay-2" />
        <StatCard icon={TrendingUp} label="نسبة الحضور" value={`${attendanceStats.percentage}%`} color="#4f6ef7" delay="animate-fade-up-delay-3" />
      </div>

      {/* Attendance chart */}
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 text-lg font-bold text-foreground">سجل الحضور — آخر ٣٠ يوم</h3>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={attendanceStats.chartData}>
            <defs>
              <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,20%,90%)" />
            <XAxis dataKey="date" tick={{ fontFamily: "Cairo", fontSize: 10 }} />
            <YAxis tick={{ fontFamily: "Cairo", fontSize: 12 }} domain={[0, 1]} ticks={[0, 1]} tickFormatter={(v) => v === 1 ? "حاضر" : "غائب"} />
            <Tooltip contentStyle={{ fontFamily: "Cairo", direction: "rtl" }} formatter={(v: number) => v === 1 ? "حاضر" : "غائب"} />
            <Area type="stepAfter" dataKey="present" stroke="#10b981" strokeWidth={2} fill="url(#colorPresent)" name="الحضور" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
