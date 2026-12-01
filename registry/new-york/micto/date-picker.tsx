"use client";

/**
 * @title Date Picker
 * @description A popover-based calendar date selection input field supporting single and range modes.
 * @categories react, component, date-picker
 */
import * as React from "react";
import { format, isValid, parseISO } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface DatePickerProps {
  mode?: "single" | "range";
  value?: string | Date | DateRange;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
  onChange?: (date: string | DateRange | undefined) => void;
}

export function DatePicker({
  mode = "single",
  value,
  placeholder,
  disabled = false,
  id,
  "aria-label": ariaLabel,
  className,
  onChange,
}: DatePickerProps) {
  const singleDateValue = React.useMemo(() => {
    if (mode !== "single" || !value) return undefined;

    if (value instanceof Date) return isValid(value) ? value : undefined;

    if (typeof value === "string") {
      const parsed = parseISO(value);
      if (isValid(parsed)) return parsed;
      const fallback = new Date(value);
      return isValid(fallback) ? fallback : undefined;
    }

    return undefined;
  }, [mode, value]);

  const rangeDateValue = React.useMemo(() => {
    if (mode !== "range" || !value || typeof value === "string" || value instanceof Date) {
      return undefined;
    }
    return value;
  }, [mode, value]);

  const buttonText = React.useMemo(() => {
    if (mode === "range") {
      if (rangeDateValue?.from && isValid(rangeDateValue.from)) {
        return rangeDateValue.to && isValid(rangeDateValue.to)
          ? `${format(rangeDateValue.from, "LLL dd, y")} - ${format(rangeDateValue.to, "LLL dd, y")}`
          : format(rangeDateValue.from, "LLL dd, y");
      }
      return placeholder || "Pick a date range";
    }

    if (singleDateValue && isValid(singleDateValue)) {
      return format(singleDateValue, "PPP");
    }

    return placeholder || "Pick a date";
  }, [mode, placeholder, rangeDateValue, singleDateValue]);

  const hasSelection =
    mode === "range" ? Boolean(rangeDateValue?.from) : Boolean(singleDateValue);

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel}
            className={cn(
              "h-9 justify-start px-3 text-left text-xs font-normal",
              mode === "range" ? "w-full sm:w-[260px]" : "w-full",
              !hasSelection && "text-muted-foreground",
            )}
          >
            <CalendarIcon
              className="mr-2 size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="truncate">{buttonText}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          {mode === "range" ? (
            <Calendar
              mode="range"
              defaultMonth={rangeDateValue?.from}
              selected={rangeDateValue}
              onSelect={(range) => onChange?.(range)}
              numberOfMonths={2}
              captionLayout="dropdown"
            />
          ) : (
            <Calendar
              mode="single"
              defaultMonth={singleDateValue}
              selected={singleDateValue}
              onSelect={(date) => {
                if (date) {
                  onChange?.(format(date, "yyyy-MM-dd HH:mm"));
                } else {
                  onChange?.(undefined);
                }
              }}
              captionLayout="dropdown"
            />
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
