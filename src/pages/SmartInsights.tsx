import { useEffect, useState, useMemo } from "react";
import { fetchAllAttendance, type AttendanceRecord } from "@/lib/firebase";
import { Lightbulb, TrendingUp, TrendingDown, Clock, Award } from "lucide-react";

const WEEKDAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

interface Insight {
  icon: typeof TrendingUp;
  title: string;
  description: string;
  type: "positive" | "negative" | "neutral";
}

export default function SmartInsights() {
  const [allData, setAllData] = useState<Record<string, Record<string, AttendanceRecord>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAttendance().then(setAllData).catch(console.error).finally(() => setLoading(false));
  }, []);

  const insights = useMemo((): Insight[] => {
    const dates = Object.keys(allData).sort();
    if (dates.length < 2) return [];

    const result: Insight[] = [];

    // Weekday analysis
    const weekdayCounts: number[] = [0, 0, 0, 0, 0, 0, 0];
    const weekdayDays: number[] = [0, 0, 0, 0, 0, 0, 0];
    dates.forEach(d => {
      const dow = new Date(d).getDay();
      weekdayCounts[dow] += Object.keys(allData[d]).length;
      weekdayDays[dow]++;
    });
    const weekdayAvg = weekdayCounts.map((c, i) => weekdayDays[i] > 0 ? c / weekdayDays[i] : 0);
    const bestDay = weekdayAvg.indexOf(Math.max(...weekdayAvg.filter((_, i) => weekdayDays[i] > 0)));
    const worstDay = weekdayAvg.indexOf(Math.min(...weekdayAvg.filter((_, i) => weekdayDays[i] > 0).concat(Infinity)));

    if (weekdayDays[bestDay] > 0) {
      result.push({ icon: TrendingUp, title: `أفضل يوم حضور: ${WEEKDAYS_AR[bestDay]}`, description: `متوسط ${Math.round(weekdayAvg[bestDay])} طالب`, type: "positive" });
    }
    if (weekdayDays[worstDay] > 0 && worstDay !== bestDay) {
      result.push({ icon: TrendingDown, title: `أقل يوم حضور: ${WEEKDAYS_AR[worstDay]}`, description: `متوسط ${Math.round(weekdayAvg[worstDay])} طالب`, type: "negative" });
    }

    // Best class
    const classCounts: Record<string, number> = {};
    Object.values(allData).forEach(day => Object.values(day).forEach(r => {
      classCounts[r.class] = (classCounts[r.class] || 0) + 1;
    }));
    const bestClass = Object.entries(classCounts).sort((a, b) => b[1] - a[1])[0];
    if (bestClass) {
      result.push({ icon: Award, title: `أكثر الفصول التزاماً: ${bestClass[0]}`, description: `${bestClass[1]} تسجيل حضور`, type: "positive" });
    }

    // Early vs late
    let earlyCount = 0, lateCount = 0;
    Object.values(allData).forEach(day => Object.values(day).forEach(r => {
      const h = parseInt(r.time?.split(":")[0] || "0", 10);
      if (h < 8) earlyCount++; else lateCount++;
    }));
    const totalScans = earlyCount + lateCount;
    if (totalScans > 0) {
      const latePercent = Math.round((lateCount / totalScans) * 100);
      result.push({
        icon: Clock,
        title: latePercent > 30 ? "نسبة تأخير مرتفعة" : "معظم الطلاب يحضرون مبكراً",
        description: `${latePercent}% من التسجيلات بعد الساعة 8:00`,
        type: latePercent > 30 ? "negative" : "positive",
      });
    }

    // Trend
    if (dates.length >= 4) {
      const half = Math.floor(dates.length / 2);
      const firstHalf = dates.slice(0, half).reduce((s, d) => s + Object.keys(allData[d]).length, 0) / half;
      const secondHalf = dates.slice(half).reduce((s, d) => s + Object.keys(allData[d]).length, 0) / (dates.length - half);
      const change = Math.round(((secondHalf - firstHalf) / (firstHalf || 1)) * 100);
      if (Math.abs(change) > 5) {
        result.push({
          icon: change > 0 ? TrendingUp : TrendingDown,
          title: change > 0 ? "الحضور في تحسن" : "الحضور في تراجع",
          description: `تغيّر بنسبة ${Math.abs(change)}% مقارنة بالفترة السابقة`,
          type: change > 0 ? "positive" : "negative",
        });
      }
    }

    return result;
  }, [allData]);

  const typeColors = { positive: "border-success/30 bg-success/5", negative: "border-destructive/30 bg-destructive/5", neutral: "border-border bg-muted/30" };
  const iconColors = { positive: "text-success", negative: "text-destructive", neutral: "text-muted-foreground" };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-foreground">
          <Lightbulb className="h-5 w-5 text-warning" /> رؤى ذكية
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {insights.map((insight, i) => (
            <div key={i} className={`rounded-lg border p-5 transition-all hover:scale-[1.02] ${typeColors[insight.type]} animate-fade-up`} style={{ animationDelay: `${i * 100}ms` }}>
              <div className="flex items-start gap-3">
                <insight.icon className={`h-6 w-6 mt-0.5 ${iconColors[insight.type]}`} />
                <div>
                  <p className="font-bold text-foreground">{insight.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{insight.description}</p>
                </div>
              </div>
            </div>
          ))}
          {insights.length === 0 && <p className="col-span-2 py-8 text-center text-sm text-muted-foreground">لا توجد بيانات كافية لاستخراج رؤى</p>}
        </div>
      </div>
    </div>
  );
}
