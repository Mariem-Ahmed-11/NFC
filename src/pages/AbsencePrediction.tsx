import { useEffect, useState, useMemo } from "react";
import { fetchAllAttendance, type AttendanceRecord } from "@/lib/firebase";
import { AlertTriangle, TrendingDown, Brain } from "lucide-react";
import StatCard from "@/components/StatCard";

const WEEKDAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

interface PredictionResult {
  id: string;
  name: string;
  className: string;
  probability: number;
  reason: string;
  riskLevel: "high" | "medium" | "low";
}

export default function AbsencePrediction() {
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAttendance().then(setAllData).catch(console.error).finally(() => setLoading(false));
  }, []);

  const predictions = useMemo((): PredictionResult[] => {
    const totalDays = Object.keys(allData).length;
    if (totalDays < 1) return [];

    const studentData: Record<string, { name: string; className: string; presentDays: number; dayOfWeekAbsences: number[]; consecutiveAbsences: number }> = {};

    // Build student profiles
    const sortedDates = Object.keys(allData).sort();
    const allStudentIds = new Set<string>();
    Object.values(allData).forEach(day => Object.keys(day).forEach(id => allStudentIds.add(id)));

    allStudentIds.forEach(id => {
      let name = "";
      let className = "";
      let presentDays = 0;
      const dayOfWeekPresence = [0, 0, 0, 0, 0, 0, 0];
      let consecutiveAbsences = 0;
      let currentStreak = 0;

      sortedDates.forEach(dateStr => {
        const dayOfWeek = new Date(dateStr).getDay();
        if (allData[dateStr][id]) {
          name = allData[dateStr][id].name;
          className = allData[dateStr][id].class;
          presentDays++;
          dayOfWeekPresence[dayOfWeek]++;
          currentStreak = 0;
        } else {
          currentStreak++;
          consecutiveAbsences = Math.max(consecutiveAbsences, currentStreak);
        }
      });

      if (!name) return;

      // Find weakest day
      const dayOfWeekAbsences = dayOfWeekPresence.map((p, i) => {
        const totalOfDay = sortedDates.filter(d => new Date(d).getDay() === i).length;
        return totalOfDay > 0 ? totalOfDay - p : 0;
      });

      studentData[id] = { name, className, presentDays, dayOfWeekAbsences, consecutiveAbsences };
    });

    // Calculate predictions
    return Object.entries(studentData)
      .map(([id, data]) => {
        const attendanceRate = data.presentDays / totalDays;
        const absenceRate = 1 - attendanceRate;

        // Find worst weekday
        const worstDayIdx = data.dayOfWeekAbsences.indexOf(Math.max(...data.dayOfWeekAbsences));
        const worstDayAbsences = data.dayOfWeekAbsences[worstDayIdx];

        let probability = Math.round(absenceRate * 60 + (data.consecutiveAbsences > 2 ? 20 : 0) + (worstDayAbsences > 2 ? 15 : 0));
        probability = Math.min(probability, 98);

        let reason = "";
        if (data.consecutiveAbsences > 2) reason = `غيابات متتالية (${data.consecutiveAbsences} أيام)`;
        else if (worstDayAbsences > 1) reason = `غياب متكرر يوم ${WEEKDAYS_AR[worstDayIdx]}`;
        else if (absenceRate > 0.3) reason = "نسبة حضور منخفضة";
        else reason = "نمط غياب عشوائي";

        const riskLevel: "high" | "medium" | "low" = probability > 60 ? "high" : probability > 35 ? "medium" : "low";

        return { id, name: data.name, className: data.className, probability, reason, riskLevel };
      })
      .filter(p => p.probability > 20)
      .sort((a, b) => b.probability - a.probability)
      .slice(0, 10);
  }, [allData]);

  const riskColors = { high: "text-destructive", medium: "text-warning", low: "text-muted-foreground" };
  const riskBg = { high: "bg-destructive/10", medium: "bg-warning/10", low: "bg-muted" };
  const riskLabels = { high: "خطر عالي", medium: "خطر متوسط", low: "خطر منخفض" };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="animate-fade-up"><StatCard icon={Brain} label="تنبؤات الذكاء الاصطناعي" value={predictions.length} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={AlertTriangle} label="خطر عالي" value={predictions.filter(p => p.riskLevel === "high").length} color="#f43f5e" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={TrendingDown} label="خطر متوسط" value={predictions.filter(p => p.riskLevel === "medium").length} color="#f59e0b" /></div>
      </div>

      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
          <Brain className="h-5 w-5 text-primary" /> توقعات الغياب
        </h3>
        <div className="space-y-3">
          {predictions.map((p, i) => (
            <div key={p.id} className="flex items-center gap-4 rounded-lg border border-border/50 p-4 transition-all hover:bg-muted/30 animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${riskBg[p.riskLevel]}`}>
                <AlertTriangle className={`h-5 w-5 ${riskColors[p.riskLevel]}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-foreground">{p.name}</p>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{p.className}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{p.reason}</p>
              </div>
              <div className="text-left">
                <p className={`text-lg font-bold ${riskColors[p.riskLevel]}`}>{p.probability}%</p>
                <span className={`text-xs font-medium ${riskColors[p.riskLevel]}`}>{riskLabels[p.riskLevel]}</span>
              </div>
            </div>
          ))}
          {predictions.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا توجد بيانات كافية للتنبؤ</p>}
        </div>
      </div>
    </div>
  );
}
