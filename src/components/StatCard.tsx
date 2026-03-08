import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  color?: string;
  delay?: string;
}

export default function StatCard({ icon: Icon, label, value, color, delay = "animate-fade-up" }: StatCardProps) {
  return (
    <div className={`card-shadow hover-lift flex items-center gap-4 rounded-xl bg-card p-5 ${delay}`}>
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: color ? `${color}14` : 'hsl(270, 50%, 55%, 0.08)' }}
      >
        <Icon className="h-6 w-6" style={{ color: color || 'hsl(270, 50%, 55%)' }} />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}
