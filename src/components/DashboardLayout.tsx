import { Outlet, NavLink, useLocation } from "react-router-dom";
import { CalendarDays, BarChart3, Bell, Clock, Search, GraduationCap, Radio, Monitor, Brain, Award, MapPin, PlayCircle, Lightbulb, ShieldAlert, MessageSquare, Trophy, UserMinus, Menu, X, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import NotificationPanel from "@/components/NotificationPanel";

const navItems = [
  { to: "/today", label: "حضور اليوم", icon: CalendarDays },
  { to: "/history", label: "السجل التاريخي", icon: Clock },
  { to: "/analytics", label: "التحليلات", icon: BarChart3 },
  { to: "/monitor", label: "المراقبة المباشرة", icon: Radio },
  { to: "/notifications", label: "إشعارات الغياب", icon: Bell },
  { to: "/prediction", label: "توقعات الغياب", icon: Brain },
  { to: "/absence-scan", label: "مسح الغياب المباشر", icon: UserMinus },
  { to: "/behavior", label: "درجات السلوك", icon: Award },
  { to: "/gamification", label: "الترتيب والمنافسة", icon: Trophy },
  { to: "/school-map", label: "خريطة المدرسة", icon: MapPin },
  { to: "/replay", label: "إعادة التشغيل", icon: PlayCircle },
  { to: "/insights", label: "رؤى ذكية", icon: Lightbulb },
  { to: "/parent-notify", label: "إشعارات الأولياء", icon: MessageSquare },
  { to: "/emergency", label: "وضع الطوارئ", icon: ShieldAlert },
  { to: "/live-screen", label: "شاشة العرض", icon: Monitor },
];

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? "صباح الخير" : "مساء الخير";
}

export default function DashboardLayout({ onLogout }: { onLogout?: () => void }) {
  const location = useLocation();
  const [time, setTime] = useState(new Date());
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  // Close mobile nav on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const currentPage = navItems.find((n) => n.to === location.pathname)?.label || "لوحة التحكم";

  const sidebarContent = (
    <>
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-foreground/20">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold leading-tight">نظام الحضور</h1>
          <p className="text-xs opacity-70">المدرسي</p>
        </div>
      </div>

      <ScrollArea className="flex-1 px-3">
        <nav>
          <ul className="space-y-0.5 pb-4">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-primary-foreground/20 shadow-sm"
                        : "hover:bg-primary-foreground/10 opacity-75 hover:opacity-100"
                    }`
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </ScrollArea>

      <div className="border-t border-primary-foreground/10 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground/20 text-sm font-bold">م</div>
            <div>
              <p className="text-sm font-semibold">مدير النظام</p>
              <p className="text-xs opacity-60">admin@school.sa</p>
            </div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              className="rounded-lg p-2 hover:bg-primary-foreground/10 transition-colors opacity-70 hover:opacity-100"
              title="تسجيل الخروج"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen w-full font-cairo">
      {/* Desktop Sidebar */}
      <aside className="fixed right-0 top-0 z-50 hidden h-screen w-64 flex-col gradient-primary text-primary-foreground shadow-xl lg:flex">
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile Sidebar */}
      <aside className={`fixed right-0 top-0 z-50 flex h-screen w-72 flex-col gradient-primary text-primary-foreground shadow-2xl transition-transform duration-300 lg:hidden ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}>
        <button onClick={() => setMobileOpen(false)} className="absolute left-4 top-5 rounded-lg p-2 hover:bg-primary-foreground/10 transition-colors">
          <X className="h-5 w-5" />
        </button>
        {sidebarContent}
      </aside>

      <div className="lg:mr-64 flex flex-1 flex-col w-full">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/50 bg-card/80 px-4 py-3 backdrop-blur-md sm:px-8 sm:py-4">
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 transition-colors hover:bg-muted lg:hidden">
              <Menu className="h-5 w-5 text-foreground" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-foreground sm:text-xl">{getGreeting()}، مدير النظام 👋</h2>
              <p className="text-xs text-muted-foreground sm:text-sm">{currentPage}</p>
            </div>
            <div className="mr-2 hidden items-center gap-2 rounded-full bg-success/10 px-3 py-1.5 sm:flex">
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-success" />
              <span className="text-xs font-medium text-success">متصل</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="بحث عن طالب..."
                className="h-10 w-48 rounded-xl border border-border bg-background pr-10 pl-4 text-sm outline-none transition-all focus:w-64 focus:border-primary focus:ring-2 focus:ring-primary/20 lg:w-64"
              />
            </div>
            <NotificationPanel />
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
