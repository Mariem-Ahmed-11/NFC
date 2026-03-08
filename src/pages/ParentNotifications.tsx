import { useEffect, useState, useMemo } from "react";
import { fetchAttendanceByDate, getTodayDate, formatRecords, SCHOOL_STRUCTURE, TOTAL_STUDENTS, type AttendanceRecord } from "@/lib/firebase";
import { MessageSquare, Send, Phone } from "lucide-react";
import StatCard from "@/components/StatCard";

export default function ParentNotifications() {
  const [records, setRecords] = useState<(AttendanceRecord & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [sentMessages, setSentMessages] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchAttendanceByDate(getTodayDate())
      .then(data => setRecords(formatRecords(data)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const absentStudents = useMemo(() => {
    // Students who have records on previous days but not today
    // Since we only have today's data, we show present students for notification
    return records.map(r => ({
      id: r.id,
      name: r.name,
      className: r.class,
      parentPhone: r.parentPhone,
      status: "present" as const,
    }));
  }, [records]);

  const markSent = (id: string) => setSentMessages(prev => new Set(prev).add(id));

  const generateMessage = (name: string, status: "absent" | "late" | "present") => {
    if (status === "absent") return `📩 ولي أمر الطالب ${name}، نعلمكم بأن ابنكم لم يسجل حضوره اليوم. يرجى التواصل مع الإدارة.`;
    if (status === "late") return `📩 ولي أمر الطالب ${name}، نعلمكم بأن ابنكم تأخر عن موعد الحضور اليوم.`;
    return `✅ ولي أمر الطالب ${name}، تم تسجيل حضور ابنكم بنجاح اليوم.`;
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="animate-fade-up"><StatCard icon={MessageSquare} label="إشعارات جاهزة" value={records.length} color="#4f6ef7" /></div>
        <div className="animate-fade-up-delay-1"><StatCard icon={Send} label="تم الإرسال" value={sentMessages.size} color="#10b981" /></div>
        <div className="animate-fade-up-delay-2"><StatCard icon={Phone} label="في الانتظار" value={records.length - sentMessages.size} color="#f59e0b" /></div>
      </div>

      <div className="animate-fade-up card-shadow rounded-lg bg-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
          <MessageSquare className="h-5 w-5 text-primary" /> إشعارات أولياء الأمور
        </h3>
        <div className="space-y-3">
          {absentStudents.map((s, i) => (
            <div key={s.id} className="rounded-lg border border-border/50 p-4 animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{s.name.charAt(0)}</div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.className} • <span dir="ltr">{s.parentPhone}</span></p>
                  </div>
                </div>
                {sentMessages.has(s.id) ? (
                  <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">✔ تم الإرسال</span>
                ) : (
                  <div className="flex gap-2">
                    <a href={`https://wa.me/${s.parentPhone?.replace("+", "")}?text=${encodeURIComponent(generateMessage(s.name, "present"))}`} target="_blank" rel="noreferrer" onClick={() => markSent(s.id)} className="rounded-lg bg-success px-3 py-1.5 text-xs font-bold text-success-foreground transition-colors hover:bg-success/90">
                      واتساب
                    </a>
                    <button onClick={() => markSent(s.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90">
                      تم الإرسال
                    </button>
                  </div>
                )}
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground" dir="rtl">
                {generateMessage(s.name, "present")}
              </div>
            </div>
          ))}
          {absentStudents.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا توجد إشعارات</p>}
        </div>
      </div>
    </div>
  );
}
