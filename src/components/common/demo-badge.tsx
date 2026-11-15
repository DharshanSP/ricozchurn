import { Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DATA_SOURCE_NOTICE, DATA_SOURCE_LABEL } from "@/constants/app";
import { cn } from "@/lib/utils";

export function DatabaseBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="outline"
          className={cn(
            "cursor-help gap-1.5 border-dashed border-slate-300 bg-slate-50 font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
            className
          )}
        >
          <Database className="size-3" />
          {DATA_SOURCE_LABEL}
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-xs text-balance">
        {DATA_SOURCE_NOTICE}
      </TooltipContent>
    </Tooltip>
  );
}
