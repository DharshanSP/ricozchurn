import { cn } from "@/lib/utils";
import type { SelectOption } from "@/types/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function FilterSelect({
  value,
  onChange,
  options,
  placeholder = "All",
  label,
  className,
  triggerClassName,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  className?: string;
  triggerClassName?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {label ? (
        <span className="shrink-0 text-xs font-medium text-muted-foreground">
          {label}
        </span>
      ) : null}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          size="sm"
          aria-label={ariaLabel ?? label ?? placeholder}
          className={cn("h-8 min-w-36", triggerClassName)}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
