import { useEffect, useState, useMemo } from "react";
import { fetchAttendanceByDate, fetchAllAttendance, getTodayDate, formatRecords, formatTime12h, TOTAL_STUDENTS, SCHOOL_STRUCTURE, type AttendanceRecord } from "@/lib/firebase";
import { UserMinus, Send, Filter, Download, Search } from "lucide-react";
import StatCard from "@/components/StatCard";
import { exportToCSV, exportToExcel } from "@/lib/export";

interface AbsentStudent {
  id: string;
  name: string;
  className: string;
  parentPhone: string;
  lastSeen: string | null;
  lastSeenDate: string | null;
  absenceFrequency: number;
}

export default function LiveAbsenceScan() {
  const [todayRecords, setTodayRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "class" | "frequency">("frequency");
  const [sentNotifications, setSentNotifications] = useState<Set<string>>(new Set());

  const loadData = async () => {
    try {
      const [todayData, all] = await Promise.all([
        fetchAttendanceByDate(getTodayDate()),
        fetchAllAttendance(),
      ]);
      setTodayRecords(formatRecords(todayData));
      setAllData(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  const absentStudents = useMemo((): AbsentStudent[] => {
    const todayIds = new Set(todayRecords.map(r => r.id));
    const studentMap: Record<string, { name: string; className: string; parentPhone: string; lastSeen: string | null; lastSeenDate: string | null; totalAbsences: number }> = {};

    const sortedDates = Object.keys(allData).sort();
    const totalDays = sortedDates.length;

    // Build profile for all students ever seen
    sortedDates.forEach(dateStr => {
      Object.entries(allData[dateStr]).forEach(([id, record]) => {
        if (!studentMap[id]) {
          studentMap[id] = { name: record.name, className: record.class, parentPhone: record.parentPhone, lastSeen: null, lastSeenDate: null, totalAbsences: 0 };
        }
        studentMap[id].name = record.name;
        studentMap[id].className = record.class;
        studentMap[id].parentPhone = record.parentPhone;
        studentMap[id].lastSeen = record.time;
        studentMap[id].lastSeenDate = dateStr;
      });
    });

    // Calculate absences (days where student was NOT present)
    Object.keys(studentMap).forEach(id => {
      let absences = 0;
      sortedDates.forEach(dateStr => {
        if (!allData[dateStr][id]) absences++;
      });
      studentMap[id].totalAbsences = absences;
    });

    // Filter to only absent today
    return Object.entries(studentMap)
      .filter(([id]) => !todayIds.has(id))
      .map(([id, data]) => ({
        id,
        name: data.name,
        className: data.className,
        parentPhone: data.parentPhone,
        lastSeen: data.lastSeen ? formatTime12h(data.lastSeen) : null,
        lastSeenDate: data.lastSeenDate,
        absenceFrequency: data.totalAbsences,
      }));
  }, [todayRecords, allData]);

  const allClasses = useMemo(() => {
    const classes = new Set<string>();
    SCHOOL_STRUCTURE.grades.forEach(g => g.classes.forEach(c => classes.add(c)));
    absentStudents.forEach(s => classes.add(s.className));
    return [...classes].sort();
  }, [absentStudents]);

  const filtered = useMemo(() => {
    let result = absentStudents;
    if (search) result = result.filter(s => s.name.includes(search) || s.id.includes(search));
    if (classFilter) result = result.filter(s => s.className === classFilter);
    if (sortBy === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name, "ar"));
    else if (sortBy === "class") result = [...result].sort((a, b) => a.className.localeCompare(b.className));
    else result = [...result].sort((a, b) => b.absenceFrequency - a.absenceFrequency);
    return result;
  }, [absentStudents, search, classFilter, sortBy]);

  const highAbsenceRate = absentStudents.length / TOTAL_STUDENTS > 0.2;

  const markSent = (id: string) => setSentNotifications(prev => new Set(prev).add(id));

  const generateMessage = (name: string) =>
    `📩 ولي أمر الطالب ${name}، نعلمكم بأن ابنكم لم يسجل حضوره اليوم. يرجى التواصل مع الإدارة.`;

  const exportAbsentList = (format: "csv" | "excel") => {
    const exportData = filtered.map(s => ({
      id: s.id,
      name: s.name,
      class: s.className,
      time: s.lastSeen || "--",
      date: s.lastSeenDate || "--",
      parentPhone: s.parentPhone,
    }));
    if (format === "csv") exportToCSV(exportData, `absent-${getTodayDate()}`);
    else exportToExcel(exportData, `absent-${getTodayDate()}`);
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="animate-fade-up"><StatCard icon={UserMinus} label="الغائبون اليوم" value={absentStudents.length} color="#f43f5e" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Send} label="إشعارات مرسلة" value={sentNotifications.size} color="#10b981" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={Filter} label="نسبة الغياب" value={`${TOTAL_STUDENTS > 0 ? Math.round((absentStudents.length / TOTAL_STUDENTS) * 100) : 0}%`} color="#f59e0b" /></div>
        <div className="animate-fade-up-delay-3"><StatCard icon={UserMinus} label="إجمالي الطلاب" value={TOTAL_STUDENTS} color="#4f6ef7" /></div>
      </div>

      {/* Alert for high absence */}
      {highAbsenceRate && (
        <div className="animate-fade-up rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm font-bold text-destructive">
          ⚠️ تنبيه: نسبة الغياب تجاوزت 20% — يرجى المتابعة مع أولياء الأمور
        </div>
      )}

      {/* Filters & Actions */}
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <UserMinus className="h-5 w-5 text-destructive" /> ❌ الطلاب الغائبون
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => exportAbsentList("csv")} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button onClick={() => exportAbsentList("excel")} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted">
              <Download className="h-3.5 w-3.5" /> Excel
            </button>
            <select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary">
              <option value="">كل الفصول</option>
              {allClasses.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary">
              <option value="frequency">الأكثر غياباً</option>
              <option value="name">الاسم</option>
              <option value="class">الفصل</option>
            </select>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." className="h-9 w-40 rounded-lg border border-border bg-background pr-9 pl-3 text-sm outline-none focus:border-primary" />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((s, i) => (
            <div key={s.id} className="flex items-center gap-4 rounded-lg border border-border/50 p-4 transition-all hover:bg-muted/30 animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-sm font-bold text-destructive">
                {s.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-foreground">{s.name}</p>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{s.className}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  آخر حضور: {s.lastSeen ? `${s.lastSeen} (${s.lastSeenDate})` : "لم يسبق التسجيل"}
                  {s.absenceFrequency > 0 && <span className="mr-3 text-destructive">• {s.absenceFrequency} أيام غياب</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {sentNotifications.has(s.id) ? (
                  <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">✔ تم</span>
                ) : (
                  <>
                    <a
                      href={`https://wa.me/${s.parentPhone?.replace("+", "")}?text=${encodeURIComponent(generateMessage(s.name))}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => markSent(s.id)}
                      className="rounded-lg bg-success px-3 py-1.5 text-xs font-bold text-success-foreground transition-colors hover:bg-success/90"
                    >
                      واتساب
                    </a>
                    <button onClick={() => markSent(s.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90">
                      إرسال
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا يوجد طلاب غائبون — ممتاز! 🎉</p>}
        </div>
      </div>
    </div>
  );
}
