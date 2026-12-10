import type { LucideIcon } from 'lucide-react';

export interface StatCardProps {
  label: string;
  value: string;
  unit: string;
  hint: string;
  icon: LucideIcon;
  accent: string;
}

/** Həftəlik aktivlik KPI kartı (4-lü grid, JetBrains Mono rəqəmlər). */
export function StatCard({ label, value, unit, hint, icon: Icon, accent }: StatCardProps) {
  return (
    <div className="bl-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-semibold leading-tight text-muted">{label}</p>
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-line"
          style={{ backgroundColor: 'var(--bg-subtle)', color: accent }}
        >
          <Icon size={16} strokeWidth={2} />
        </span>
      </div>

      <p className="mt-3 flex items-baseline gap-1">
        <span className="bl-figure text-[28px] font-semibold leading-none text-ink">{value}</span>
        <span className="text-[12px] font-medium text-muted">{unit}</span>
      </p>

      <p className="mt-2 text-[11.5px] leading-snug text-muted">{hint}</p>
    </div>
  );
}

export default StatCard;
