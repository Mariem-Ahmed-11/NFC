import { useState } from "react";
import { fetchAttendanceByDate } from "@/lib/firebase";
import { UserSearch, CheckCircle2, XCircle } from "lucide-react";

export default function AbsenceNotifications() {
  const [studentId, setStudentId] = useState("");
  const [date, setDate] = useState("");
  const [result, setResult] = useState<null | "present" | "absent">(null);
  const [studentName, setStudentName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCheck = async () => {
    if (!studentId || !date) return;
    setLoading(true);
    setResult(null);
    try {
      const data = await fetchAttendanceByDate(date);
      if (data[studentId]) {
        setResult("present");
        setStudentName(data[studentId].name);
      } else {
        setResult("absent");
        setStudentName("");
      }
    } catch {
      setResult("absent");
      setStudentName("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="animate-fade-up card-shadow rounded-lg bg-card p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <UserSearch className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">التحقق من حضور طالب</h2>
            <p className="text-sm text-muted-foreground">أدخل رقم الطالب والتاريخ للتحقق</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-foreground">رقم الطالب (ID)</label>
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="أدخل رقم الطالب"
              className="h-11 rounded-lg border border-border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-foreground">التاريخ</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 rounded-lg border border-border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            onClick={handleCheck}
            disabled={!studentId || !date || loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            ) : (
              <>
                <UserSearch className="h-4 w-4" />
                تحقق الآن
              </>
            )}
          </button>
        </div>
      </div>

      {result === "present" && (
        <div className="animate-fade-up card-shadow flex items-center gap-4 rounded-lg border-2 border-success/30 bg-success/5 p-6">
          <CheckCircle2 className="h-10 w-10 text-success" />
          <div>
            <p className="text-lg font-bold text-success">الطالب حاضر ✓</p>
            <p className="text-sm text-muted-foreground">
              {studentName && <span className="font-medium text-foreground">{studentName} — </span>}
              تم تسجيل الحضور بتاريخ {date}
            </p>
          </div>
        </div>
      )}

      {result === "absent" && (
        <div className="animate-fade-up card-shadow flex items-center gap-4 rounded-lg border-2 border-destructive/30 bg-destructive/5 p-6">
          <XCircle className="h-10 w-10 text-destructive" />
          <div>
            <p className="text-lg font-bold text-destructive">الطالب غائب ✗</p>
            <p className="text-sm text-muted-foreground">
              لم يتم تسجيل حضور للطالب رقم {studentId} بتاريخ {date}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
