import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { RISK_CONFIG } from "@/constants/risk";
import type { RiskLevel } from "@/types/common";

export function RiskBadge({
  level,
  showDot = true,
  className,
}: {
  level: RiskLevel;
  showDot?: boolean;
  className?: string;
}) {
  const config = RISK_CONFIG[level];
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 font-medium", config.badgeClass, className)}
    >
      {showDot ? (
        <span className={cn("size-1.5 rounded-full", config.dotClass)} />
      ) : null}
      {config.label}
    </Badge>
  );
}
