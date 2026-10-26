import * as React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

export interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: string;
  changeType?: "positive" | "neutral" | "negative";
  icon: LucideIcon;
  iconColor?: string;
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  change,
  changeType = "positive",
  icon: Icon,
  iconColor = "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm transition-all hover:border-slate-700/80 hover:shadow-lg hover:shadow-indigo-500/5",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </p>
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl border", iconColor)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <div className="text-2xl font-bold tracking-tight text-white">{value}</div>
        {change && (
          <span
            className={cn(
              "text-[11px] font-semibold",
              changeType === "positive" && "text-emerald-400",
              changeType === "negative" && "text-rose-400",
              changeType === "neutral" && "text-slate-400"
            )}
          >
            {change}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      )}
    </div>
  );
}
