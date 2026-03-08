import { useEffect, useState } from "react";
import { fetchAttendanceByDate, getTodayDate, formatRecords, formatTime12h, SCHOOL_STRUCTURE, type AttendanceRecord } from "@/lib/firebase";
import { ShieldAlert, Users, Building2, Phone } from "lucide-react";
import StatCard from "@/components/StatCard";

export default function EmergencyMode() {
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAttendanceByDate(getTodayDate());
        setRecords(formatRecords(data).sort((a, b) => a.class.localeCompare(b.class)));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  const filtered = filter ? records.filter(r => r.class.startsWith(filter) || r.name.includes(filter)) : records;
  const buildingCounts = { A: 0, B: 0, C: 0 };
  records.forEach(r => {
    const p = r.class.charAt(0).toUpperCase();
    if (p in buildingCounts) buildingCounts[p as keyof typeof buildingCounts]++;
  });

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="animate-fade-up rounded-lg border-2 border-destructive bg-destructive/5 p-6">
        <div className="flex items-center gap-3 mb-2">
          <ShieldAlert className="h-7 w-7 text-destructive" />
          <h2 className="text-xl font-bold text-destructive">🚨 وضع الطوارئ</h2>
        </div>
        <p className="text-sm text-muted-foreground">جميع الطلاب المتواجدين في المدرسة حالياً — مفيد لإجراءات الإخلاء</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="animate-fade-up"><StatCard icon={Users} label="إجمالي المتواجدين" value={records.length} color="#f43f5e" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Building2} label="مبنى A" value={buildingCounts.A} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={Building2} label="مبنى B" value={buildingCounts.B} color="#10b981" /></div>
        <div className="animate-fade-up-delay-3"><StatCard icon={Building2} label="مبنى C" value={buildingCounts.C} color="#f59e0b" /></div>
      </div>

      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-foreground">قائمة الطلاب المتواجدين</h3>
          <input type="text" placeholder="بحث بالاسم أو الفصل..." value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm w-64" />
        </div>
        <div className="overflow-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="p-3 text-right font-semibold text-foreground">#</th>
                <th className="p-3 text-right font-semibold text-foreground">الطالب</th>
                <th className="p-3 text-right font-semibold text-foreground">الفصل</th>
                <th className="p-3 text-right font-semibold text-foreground">وقت الدخول</th>
                <th className="p-3 text-right font-semibold text-foreground">هاتف ولي الأمر</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr key={r.id} className="border-t border-border/50 transition-colors hover:bg-muted/30">
                  <td className="p-3 text-muted-foreground">{i + 1}</td>
                  <td className="p-3 font-medium text-foreground">{r.name}</td>
                  <td className="p-3"><span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{r.class}</span></td>
                  <td className="p-3 text-muted-foreground">{formatTime12h(r.time)}</td>
                  <td className="p-3">
                    <a href={`tel:${r.parentPhone}`} className="flex items-center gap-1 text-primary hover:underline" dir="ltr">
                      <Phone className="h-3 w-3" />{r.parentPhone}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا يوجد طلاب متواجدين</p>}
        </div>
      </div>
    </div>
  );
}
