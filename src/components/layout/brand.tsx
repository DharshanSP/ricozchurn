import Link from "next/link";
import { Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME, APP_TAGLINE } from "@/constants/app";

export function Brand({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/dashboard"
      className={cn(
        "flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/60",
        collapsed ? "justify-center" : "",
        className
      )}
      aria-label={`${APP_NAME} home`}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Activity className="size-4.5" strokeWidth={2.4} />
      </span>
      {!collapsed ? (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-semibold tracking-tight text-white">
            {APP_NAME}
          </span>
          <span className="truncate text-[11px] text-sidebar-foreground/60">
            {APP_TAGLINE}
          </span>
        </span>
      ) : null}
    </Link>
  );
}
