import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { fetchAttendanceByDate, getTodayDate, formatRecords, formatTime12h, fetchAllAttendance, TOTAL_STUDENTS, TOTAL_CLASSES, type AttendanceRecord } from "@/lib/firebase";
import { Users, Percent, Clock, BookOpen, Search, UserMinus, School, Download } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import StatCard from "@/components/StatCard";
import { exportToCSV, exportToExcel } from "@/lib/export";

const CLASS_COLORS = ["#9b59b6", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#06b6d4", "#ec4899"];

export default function TodayAttendance() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [todayData, all] = await Promise.all([
        fetchAttendanceByDate(getTodayDate()),
        fetchAllAttendance(),
      ]);
      setRecords(formatRecords(todayData));
      setAllData(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const filtered = useMemo(
    () => records.filter((r) => r.name.includes(search) || r.class.includes(search) || r.id.includes(search)),
    [records, search]
  );

  const uniqueClasses = useMemo(() => [...new Set(records.map((r) => r.class))], [records]);
  const lastScan = records.length > 0 ? formatTime12h(records.sort((a, b) => b.time.localeCompare(a.time))[0].time) : "--:--";
  const absentCount = TOTAL_STUDENTS - records.length;

  const lineData = useMemo(() => {
    const days: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const dayName = d.toLocaleDateString("ar-SA", { weekday: "short" });
      const count = allData[key] ? Object.keys(allData[key]).length : 0;
      days.push({ date: dayName, count });
    }
    return days;
  }, [allData]);

  const donutData = useMemo(() => {
    const map: Record<string, number> = {};
    records.forEach((r) => { map[r.class] = (map[r.class] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [records]);

  const recent = useMemo(
    () => [...records].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 6),
    [records]
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard icon={Users} label="إجمالي الحضور" value={records.length} color="#9b59b6" delay="animate-fade-up" />
        <StatCard icon={Percent} label="نسبة الحضور" value={records.length > 0 ? `${Math.round((records.length / TOTAL_STUDENTS) * 100)}%` : "0%"} color="#10b981" delay="animate-fade-up-delay-1" />
        <StatCard icon={Clock} label="آخر تسجيل" value={lastScan} color="#f59e0b" delay="animate-fade-up-delay-2" />
        <StatCard icon={BookOpen} label="فصول حاضرة" value={uniqueClasses.length} color="#8b5cf6" delay="animate-fade-up-delay-3" />
        <StatCard icon={Users} label="إجمالي الطلاب" value={TOTAL_STUDENTS} color="#06b6d4" delay="animate-fade-up" />
        <StatCard icon={UserMinus} label="الغائبون اليوم" value={absentCount} color="#f43f5e" delay="animate-fade-up-delay-1" />
        <StatCard icon={School} label="إجمالي الفصول" value={TOTAL_CLASSES} color="#ec4899" delay="animate-fade-up-delay-2" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Line Chart */}
          <div className="animate-fade-up card-shadow hover-lift rounded-xl bg-card p-6">
            <h3 className="mb-4 text-lg font-bold text-foreground">حضور آخر ٧ أيام</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={lineData}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(270, 50%, 55%)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(270, 50%, 55%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(270, 15%, 92%)" />
                <XAxis dataKey="date" tick={{ fontFamily: "Cairo", fontSize: 12 }} />
                <YAxis tick={{ fontFamily: "Cairo", fontSize: 12 }} />
                <Tooltip contentStyle={{ fontFamily: "Cairo", direction: "rtl", borderRadius: "12px", border: "1px solid hsl(270, 15%, 92%)" }} />
                <Area type="monotone" dataKey="count" stroke="hsl(270, 50%, 55%)" strokeWidth={3} fill="url(#colorCount)" name="عدد الحضور" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div className="animate-fade-up-delay-1 card-shadow rounded-xl bg-card p-6">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-lg font-bold text-foreground">سجل الحضور</h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => exportToCSV(filtered, `attendance-${getTodayDate()}`)}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:bg-muted hover:border-primary/30"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
                <button
                  onClick={() => exportToExcel(filtered, `attendance-${getTodayDate()}`)}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:bg-muted hover:border-primary/30"
                >
                  <Download className="h-3.5 w-3.5" /> Excel
                </button>
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="بحث..."
                    className="h-9 w-40 rounded-lg border border-border bg-background pr-9 pl-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-48"
                  />
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-3 pr-4 text-right font-medium">اسم الطالب</th>
                    <th className="py-3 text-right font-medium">الفصل</th>
                    <th className="py-3 text-right font-medium">وقت الحضور</th>
                    <th className="py-3 text-right font-medium hidden sm:table-cell">هاتف ولي الأمر</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-b border-border/50 transition-colors hover:bg-primary/5 cursor-pointer" onClick={() => navigate(`/student/${r.id}`)}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {r.name.charAt(0)}
                          </div>
                          <span className="font-medium text-foreground hover:text-primary transition-colors">{r.name}</span>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{r.class}</span>
                      </td>
                      <td className="py-3 text-muted-foreground">{formatTime12h(r.time)}</td>
                      <td className="py-3 text-muted-foreground hidden sm:table-cell" dir="ltr">{r.parentPhone}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">لا توجد بيانات</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Donut */}
          <div className="animate-fade-up-delay-2 card-shadow hover-lift rounded-xl bg-card p-6">
            <h3 className="mb-4 text-lg font-bold text-foreground">توزيع الحضور حسب الفصل</h3>
            {donutData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={donutData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                      {donutData.map((_, i) => (
                        <Cell key={i} fill={CLASS_COLORS[i % CLASS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontFamily: "Cairo", direction: "rtl", borderRadius: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {donutData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CLASS_COLORS[i % CLASS_COLORS.length] }} />
                        <span className="text-foreground">{d.name}</span>
                      </div>
                      <span className="font-semibold text-foreground">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">لا توجد بيانات</p>
            )}
          </div>

          {/* Recent scans */}
          <div className="animate-fade-up-delay-3 card-shadow hover-lift rounded-xl bg-card p-6">
            <h3 className="mb-4 text-lg font-bold text-foreground">آخر التسجيلات</h3>
            <div className="space-y-3">
              {recent.map((r) => (
                <div key={r.id + r.time} className="flex items-center gap-3 rounded-xl border border-border/50 p-3 transition-all hover:bg-primary/5 hover:border-primary/20 cursor-pointer" onClick={() => navigate(`/student/${r.id}`)}>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {r.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.class}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatTime12h(r.time)}</span>
                </div>
              ))}
              {recent.length === 0 && (
                <p className="py-4 text-center text-sm text-muted-foreground">لا توجد تسجيلات</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
