import { useNavigate } from "react-router-dom";
import { Bell, UserX, Clock, Brain, CheckCheck, Volume2, VolumeX } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNotifications, type Notification } from "@/hooks/use-notifications";

const typeConfig: Record<Notification["type"], { icon: typeof Bell; label: string; badgeClass: string }> = {
  absent: { icon: UserX, label: "غائب", badgeClass: "bg-destructive/10 text-destructive border-destructive/20" },
  late: { icon: Clock, label: "متأخر", badgeClass: "bg-warning/10 text-warning border-warning/20" },
  prediction: { icon: Brain, label: "توقع ذكي", badgeClass: "bg-primary/10 text-primary border-primary/20" },
};

export default function NotificationPanel() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, shake, muted, toggleMute } = useNotifications();
  const navigate = useNavigate();

  const handleClick = (n: Notification) => {
    markAsRead(n.id);
    if (n.studentId) {
      navigate(`/student/${n.studentId}`);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background transition-all hover:bg-muted hover:border-primary/30">
          <Bell className={`h-5 w-5 text-muted-foreground transition-transform ${shake ? "animate-bell-shake" : ""}`} />
          {unreadCount > 0 && (
            <span className="absolute -left-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground animate-scale-in">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[380px] p-0 rounded-2xl border-primary/10 shadow-lg animate-fade-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-primary/10 px-4 py-3">
          <h3 className="text-sm font-bold text-foreground">الإشعارات</h3>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleMute}
              className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
              title={muted ? "تفعيل الصوت" : "كتم الصوت"}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="h-7 gap-1 text-xs text-primary hover:text-primary"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                قراءة الكل
              </Button>
            )}
          </div>
        </div>

        {/* Notification list */}
        <ScrollArea className="max-h-[400px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <Bell className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">لا توجد إشعارات</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {notifications.map((n) => {
                const config = typeConfig[n.type];
                const Icon = config.icon;
                return (
                  <button
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-right transition-colors hover:bg-primary/5 ${
                      !n.read ? "bg-primary/[0.03]" : ""
                    }`}
                  >
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      !n.read ? "bg-primary/10" : "bg-muted"
                    }`}>
                      <Icon className={`h-4 w-4 ${!n.read ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-semibold text-foreground truncate">{n.studentName}</span>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-4 shrink-0 ${config.badgeClass}`}>
                          {config.label}
                        </Badge>
                        {!n.read && (
                          <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-muted-foreground/60">{n.studentClass}</span>
                        <span className="text-[10px] text-muted-foreground/60">•</span>
                        <span className="text-[10px] text-muted-foreground/60">{n.timestamp}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-primary/10 p-2">
          <Button
            variant="ghost"
            className="w-full text-xs text-primary hover:text-primary hover:bg-primary/5"
            onClick={() => navigate("/notifications")}
          >
            عرض كل الإشعارات
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
