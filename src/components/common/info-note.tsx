import type { ReactNode } from "react";
import { Info, FlaskConical, ShieldAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  info: {
    wrapper:
      "border-blue-200/70 bg-blue-50/60 text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100",
    icon: Info,
  },
  warning: {
    wrapper:
      "border-amber-200/70 bg-amber-50/60 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100",
    icon: ShieldAlert,
  },
  demo: {
    wrapper:
      "border-slate-200 bg-slate-50/80 text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300",
    icon: FlaskConical,
  },
  success: {
    wrapper:
      "border-emerald-200/70 bg-emerald-50/60 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100",
    icon: CircleCheck,
  },
} as const;

export function InfoNote({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const config = TONES[tone];
  const Icon = config.icon;
  return (
    <div
      className={cn(
        "flex gap-3 rounded-lg border px-3.5 py-3 text-xs leading-relaxed",
        config.wrapper,
        className
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0 opacity-80" />
      <div className="space-y-0.5">
        {title ? <p className="font-medium">{title}</p> : null}
        <div className="[&_a]:underline [&_a]:underline-offset-2">{children}</div>
      </div>
    </div>
  );
}
