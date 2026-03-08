import { useEffect, useState, useMemo } from "react";
import { fetchAttendanceByDate, getTodayDate, formatRecords, SCHOOL_STRUCTURE, type AttendanceRecord } from "@/lib/firebase";
import { Building2, Users, MapPin } from "lucide-react";
import StatCard from "@/components/StatCard";

const BUILDING_COLORS: Record<string, string> = {
  A: "from-primary to-primary/70",
  B: "from-success to-success/70",
  C: "from-warning to-warning/70",
};

const BUILDING_NAMES: Record<string, string> = {
  A: "مبنى A — الصف الأول",
  B: "مبنى B — الصف الثاني",
  C: "مبنى C — الصف الثالث",
};

export default function SchoolMap() {
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAttendanceByDate(getTodayDate());
        setRecords(formatRecords(data));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  const buildingData = useMemo(() => {
    const buildings: Record<string, { students: number; classes: string[] }> = {};

    SCHOOL_STRUCTURE.grades.forEach((grade, i) => {
      const prefix = ["A", "B", "C"][i];
      buildings[prefix] = { students: 0, classes: grade.classes };
    });

    records.forEach(r => {
      const prefix = r.class.charAt(0).toUpperCase();
      if (buildings[prefix]) buildings[prefix].students++;
    });

    return buildings;
  }, [records]);

  const totalPresent = records.length;

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="animate-fade-up"><StatCard icon={Building2} label="المباني" value={3} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Users} label="الطلاب الحاضرون" value={totalPresent} color="#10b981" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={MapPin} label="الفصول النشطة" value={Object.values(buildingData).reduce((a, b) => a + (b.students > 0 ? b.classes.length : 0), 0)} color="#f59e0b" /></div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {Object.entries(buildingData).map(([prefix, data], i) => (
          <div key={prefix} className="animate-fade-up card-shadow rounded-lg bg-card overflow-hidden" style={{ animationDelay: `${i * 100}ms` }}>
            <div className={`bg-gradient-to-l ${BUILDING_COLORS[prefix]} p-6 text-white`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">{BUILDING_NAMES[prefix]}</h3>
                  <p className="text-sm opacity-80">{data.classes.length} فصول</p>
                </div>
                <Building2 className="h-10 w-10 opacity-50" />
              </div>
              <div className="mt-4 text-4xl font-bold">{data.students}</div>
              <p className="text-sm opacity-80">طالب حاضر</p>
            </div>
            <div className="p-4">
              <p className="mb-2 text-xs font-medium text-muted-foreground">الفصول</p>
              <div className="flex flex-wrap gap-2">
                {data.classes.map(cls => {
                  const count = records.filter(r => r.class === cls).length;
                  return (
                    <div key={cls} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${count > 0 ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                      {cls} ({count})
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
