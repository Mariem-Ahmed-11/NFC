import { useState, useEffect, useCallback, useRef } from "react";
import { fetchAttendanceByDate, fetchAllAttendance, getTodayDate, formatTime12h, type AttendanceRecord, TOTAL_STUDENTS } from "@/lib/firebase";

function playNotificationBeep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Audio not supported
  }
}

export interface Notification {
  id: string;
  studentName: string;
  studentClass: string;
  type: "absent" | "late" | "prediction";
  message: string;
  timestamp: string;
  read: boolean;
  studentId?: string;
}

const LATE_THRESHOLD = "07:30";

function generatePredictionAlerts(allData: Record<string, Record<string, AttendanceRecord>>): Notification[] {
  const studentAbsenceDays: Record<string, { name: string; cls: string; count: number }> = {};
  const dates = Object.keys(allData).sort();
  const recentDates = dates.slice(-14);

  for (const date of recentDates) {
    const dayRecords = allData[date] || {};
    const seen = new Set(Object.values(dayRecords).map((r) => r.name));
    for (const otherDate of dates) {
      if (otherDate === date) continue;
      const otherRecords = allData[otherDate] || {};
      for (const rec of Object.values(otherRecords)) {
        if (!seen.has(rec.name)) {
          const key = rec.name;
          if (!studentAbsenceDays[key]) {
            studentAbsenceDays[key] = { name: rec.name, cls: rec.class, count: 0 };
          }
          studentAbsenceDays[key].count++;
        }
      }
    }
  }

  const now = new Date();
  return Object.entries(studentAbsenceDays)
    .filter(([, v]) => v.count >= 3)
    .slice(0, 5)
    .map(([key, v], i) => ({
      id: `pred-${key}-${i}`,
      studentName: v.name,
      studentClass: v.cls,
      type: "prediction" as const,
      message: `احتمال غياب ${Math.min(60 + v.count * 5, 95)}% — غياب متكرر`,
      timestamp: formatTime12h(`${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`),
      read: false,
    }));
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [muted, setMuted] = useState(() => localStorage.getItem("notif-muted") === "true");
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const today = getTodayDate();
      const [todayData, allData] = await Promise.all([
        fetchAttendanceByDate(today),
        fetchAllAttendance(),
      ]);

      const newNotifications: Notification[] = [];
      const todayRecords = Object.entries(todayData);

      // Late students
      for (const [id, rec] of todayRecords) {
        if (rec.time > LATE_THRESHOLD) {
          newNotifications.push({
            id: `late-${id}`,
            studentName: rec.name,
            studentClass: rec.class,
            type: "late",
            message: `وصل متأخراً الساعة ${formatTime12h(rec.time)}`,
            timestamp: formatTime12h(rec.time),
            read: false,
            studentId: id,
          });
        }
      }

      // Absent students — find students seen in other days but not today
      const todayNames = new Set(Object.values(todayData).map((r) => r.name));
      const allStudents = new Map<string, { name: string; cls: string; id: string }>();
      for (const [, dayData] of Object.entries(allData)) {
        for (const [id, rec] of Object.entries(dayData)) {
          if (!allStudents.has(rec.name)) {
            allStudents.set(rec.name, { name: rec.name, cls: rec.class, id });
          }
        }
      }

      const now = new Date();
      const currentTime = formatTime12h(`${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`);

      for (const [name, info] of allStudents) {
        if (!todayNames.has(name)) {
          newNotifications.push({
            id: `absent-${info.id}`,
            studentName: name,
            studentClass: info.cls,
            type: "absent",
            message: "لم يسجل حضوره اليوم",
            timestamp: currentTime,
            read: false,
            studentId: info.id,
          });
        }
      }

      // AI prediction alerts
      const predictions = generatePredictionAlerts(allData);
      newNotifications.push(...predictions);

      // Preserve read state and detect new notifications
      setNotifications((prev) => {
        const readIds = new Set(prev.filter((n) => n.read).map((n) => n.id));
        const prevIds = new Set(prev.map((n) => n.id));
        const hasNew = newNotifications.some((n) => !prevIds.has(n.id) && !readIds.has(n.id));

        if (hasNew && prev.length > 0) {
          if (!muted) playNotificationBeep();
          setShake(true);
          setTimeout(() => setShake(false), 600);
        }

        return newNotifications.map((n) => ({
          ...n,
          read: readIds.has(n.id),
        }));
      });
    } catch (e) {
      console.error("Failed to fetch notifications", e);
    } finally {
      setLoading(false);
    }
  }, [muted]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const [shake, setShake] = useState(false);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      localStorage.setItem("notif-muted", String(next));
      return next;
    });
  }, []);

  return { notifications, unreadCount, markAsRead, markAllAsRead, loading, shake, muted, toggleMute };
}
