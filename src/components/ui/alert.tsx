import * as React from "react";
import { cn } from "@/lib/utils";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "success" | "warning" | "destructive";
  title?: string;
}

export function Alert({
  className,
  variant = "info",
  title,
  children,
  ...props
}: AlertProps) {
  const configs = {
    info: {
      border: "border-sky-500/30 bg-sky-950/20 text-sky-200",
      icon: <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />,
    },
    success: {
      border: "border-emerald-500/30 bg-emerald-950/20 text-emerald-200",
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />,
    },
    warning: {
      border: "border-amber-500/30 bg-amber-950/20 text-amber-200",
      icon: <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />,
    },
    destructive: {
      border: "border-rose-500/30 bg-rose-950/20 text-rose-200",
      icon: <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />,
    },
  };

  const current = configs[variant];

  return (
    <div
      role="alert"
      className={cn(
        "relative flex items-start gap-3 rounded-xl border p-4 text-sm backdrop-blur-sm",
        current.border,
        className
      )}
      {...props}
    >
      {current.icon}
      <div className="flex-1 space-y-1">
        {title && <h5 className="font-semibold text-white tracking-tight leading-none">{title}</h5>}
        <div className="text-xs leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}
