import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function StatusBadge({
  label,
  className,
  dot = false,
}: {
  label: string;
  className?: string;
  dot?: boolean;
}) {
  return (
    <Badge variant="outline" className={cn("gap-1.5 font-medium", className)}>
      {dot ? <span className="size-1.5 rounded-full bg-current opacity-70" /> : null}
      {label}
    </Badge>
  );
}
