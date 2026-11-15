"use client";

import * as React from "react";
import { format, subDays, subMonths } from "date-fns";
import { CalendarDays } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DATE_RANGE_OPTIONS } from "@/constants/options";
import { DEMO_BASE_DATE } from "@/mock-data/seed";

export interface DateRangeSelection {
  preset: string;
  from: Date;
  to: Date;
  label: string;
}

export function getPresetRange(preset: string): DateRangeSelection {
  const to = DEMO_BASE_DATE;
  const option = DATE_RANGE_OPTIONS.find((item) => item.value === preset);
  const from = (() => {
    switch (preset) {
      case "7d":
        return subDays(to, 7);
      case "90d":
        return subDays(to, 90);
      case "6m":
        return subMonths(to, 6);
      case "12m":
        return subMonths(to, 12);
      case "30d":
      default:
        return subDays(to, 30);
    }
  })();

  return {
    preset,
    from,
    to,
    label: option?.label ?? "Custom range",
  };
}

export function DateRangePicker({
  value,
  onChange,
  className,
  align = "end",
}: {
  value: DateRangeSelection;
  onChange: (value: DateRangeSelection) => void;
  className?: string;
  align?: "start" | "center" | "end";
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<DateRange | undefined>({
    from: value.from,
    to: value.to,
  });

  function applyPreset(preset: string) {
    const next = getPresetRange(preset);
    setDraft({ from: next.from, to: next.to });
    onChange(next);
    setOpen(false);
  }

  function applyCustom() {
    if (draft?.from && draft?.to) {
      onChange({
        preset: "custom",
        from: draft.from,
        to: draft.to,
        label: `${format(draft.from, "d MMM")} – ${format(draft.to, "d MMM yyyy")}`,
      });
      setOpen(false);
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) setDraft({ from: value.from, to: value.to });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("h-8 justify-start gap-2 font-normal", className)}
        >
          <CalendarDays className="size-4 text-muted-foreground" />
          <span className="truncate">{value.label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-col gap-1 border-b p-2 sm:w-40 sm:border-b-0 sm:border-r">
            <p className="px-2 pb-1 pt-1 text-xs font-medium text-muted-foreground">
              Quick ranges
            </p>
            {DATE_RANGE_OPTIONS.map((option) => (
              <Button
                key={option.value}
                variant={value.preset === option.value ? "secondary" : "ghost"}
                size="sm"
                className="justify-start font-normal"
                onClick={() => applyPreset(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-col">
            <Calendar
              mode="range"
              numberOfMonths={1}
              defaultMonth={value.to}
              selected={draft}
              onSelect={setDraft}
              disabled={{ after: DEMO_BASE_DATE }}
              className="border-b"
            />
            <div className="flex items-center justify-between gap-2 p-2">
              <p className="px-1 text-xs text-muted-foreground">
                {draft?.from
                  ? draft.to
                    ? `${format(draft.from, "d MMM")} – ${format(draft.to, "d MMM yyyy")}`
                    : format(draft.from, "d MMM yyyy")
                  : "Select a date range"}
              </p>
              <Button
                size="sm"
                onClick={applyCustom}
                disabled={!draft?.from || !draft?.to}
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
