"use client";

/**
 * @title Daily Time Record
 * @description An employee attendance log grid with calculated totals, schedule slot columns, and adjustment filing.
 * @categories react, component, micto
 */
import * as React from "react";
import {
  Calendar,
  Clock,
  AlertTriangle,
  FileEdit,
  FileText,
  CheckCircle2,
  UserCircle,
  Check,
  CalendarDays,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export interface ScheduleSlot {
  key: string;
  label: string;
  expectedTime: string; // 24h format, e.g. "08:00"
  type: "in" | "out";
}

export interface ScheduleConfig {
  name: string;
  slots: ScheduleSlot[];
  expectedDailyHours: number;
  breakMinutes?: number;
  tardinessGraceMinutes?: number;
}

export interface DtrLogEntry {
  date: string; // Format: "YYYY-MM-DD"
  punches: Record<string, string | undefined>;
  overtimeIn?: string;
  overtimeOut?: string;
  status:
    | "regular"
    | "late"
    | "undertime"
    | "absent"
    | "leave"
    | "weekend"
    | "holiday";
  leaveType?: string;
  holidayName?: string;
  tardinessMinutes?: number;
  undertimeMinutes?: number;
}

export interface DailyTimeRecordProps extends React.HTMLAttributes<HTMLDivElement> {
  employeeId: string;
  employeeName: string;
  department: string;
  position: string;
  month: string;
  schedule: ScheduleConfig;
  logs: DtrLogEntry[];
  onFileAdjustment?: (date: string, slotKey: string) => void;
  onSaveAdjustment?: (
    date: string,
    slotKey: string,
    correctedTime: string,
    reason: string,
    notes: string,
  ) => void | Promise<void>;
}

const convert12to24 = (time12?: string): string => {
  if (!time12) return "";
  const match = time12.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "";
  const [, hoursStr, minutesStr, ampm] = match;
  if (!hoursStr || !minutesStr || !ampm) return "";
  let hours = parseInt(hoursStr, 10);
  if (ampm.toUpperCase() === "PM" && hours < 12) hours += 12;
  if (ampm.toUpperCase() === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${minutesStr}`;
};

const convert24to12 = (time24?: string): string => {
  if (!time24) return "";
  const parts = time24.split(":");
  const hoursStr = parts[0];
  const minutesStr = parts[1];
  if (!hoursStr || !minutesStr) return "";
  let hours = parseInt(hoursStr, 10);
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, "0")}:${minutesStr} ${ampm}`;
};

const toMinutes = (time24: string): number => {
  if (!time24) return 0;
  const parts = time24.split(":");
  return parseInt(parts[0] ?? "0", 10) * 60 + parseInt(parts[1] ?? "0", 10);
};

const getDefaultTime = (schedule: ScheduleConfig, slotKey: string): string => {
  const slot = schedule.slots.find((s) => s.key === slotKey);
  return slot?.expectedTime ?? "08:00";
};

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
});

// Parse YYYY-MM-DD in local time so negative UTC offsets never shift the calendar day backward.
const formatDateLabel = (dateStr: string) => {
  const isoMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const localDate = new Date(year, month - 1, day);
    if (!Number.isNaN(localDate.getTime())) {
      return {
        dayNum: String(day).padStart(2, "0"),
        dayOfWeek: WEEKDAY_FORMATTER.format(localDate),
      };
    }
  }

  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      dayNum: String(parsed.getDate()).padStart(2, "0"),
      dayOfWeek: WEEKDAY_FORMATTER.format(parsed),
    };
  }

  return { dayNum: dateStr, dayOfWeek: "" };
};

const computeDayHours = (
  log: DtrLogEntry,
  schedule: ScheduleConfig,
): number => {
  const { slots } = schedule;
  let totalMinutes = 0;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (!slot) continue;
    if (slot.type === "in") {
      const outSlot = slots.slice(i + 1).find((s) => s.type === "out");
      if (!outSlot) break;

      const inTime = log.punches[slot.key];
      const outTime = log.punches[outSlot.key];

      if (inTime && outTime) {
        const inMin = toMinutes(convert12to24(inTime));
        const outMin = toMinutes(convert12to24(outTime));
        let diff = outMin - inMin;
        if (diff < 0) diff += 24 * 60;
        totalMinutes += diff;
      }
    }
  }

  totalMinutes -= (log.tardinessMinutes ?? 0) + (log.undertimeMinutes ?? 0);
  return Math.max(0, totalMinutes / 60);
};

export const DailyTimeRecord = React.forwardRef<
  HTMLDivElement,
  DailyTimeRecordProps
>(
  (
    {
      employeeId,
      employeeName,
      department,
      position,
      month,
      schedule,
      logs,
      onFileAdjustment,
      onSaveAdjustment,
      className,
      ...props
    },
    ref,
  ) => {
    const [isSheetOpen, setIsSheetOpen] = React.useState(false);
    const [targetDate, setTargetDate] = React.useState("");
    const [targetField, setTargetField] = React.useState<string | null>(null);
    const [correctedTime, setCorrectedTime] = React.useState("");
    const [reason, setReason] = React.useState("Biometric reader sync error");
    const [notes, setNotes] = React.useState("");
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [submitError, setSubmitError] = React.useState<string | null>(null);
    const [showSuccess, setShowSuccess] = React.useState(false);

    const mountedRef = React.useRef(true);
    const formId = React.useId();

    React.useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
      };
    }, []);

    const handleSlotClick = (
      date: string,
      slotKey: string,
      currentTime?: string,
    ) => {
      if (onFileAdjustment) {
        onFileAdjustment(date, slotKey);
      } else if (onSaveAdjustment) {
        setTargetDate(date);
        setTargetField(slotKey);
        const time24 = currentTime
          ? convert12to24(currentTime)
          : getDefaultTime(schedule, slotKey);
        setCorrectedTime(time24);
        setReason("Biometric reader sync error");
        setNotes("");
        setSubmitError(null);
        setShowSuccess(false);
        setIsSheetOpen(true);
      }
    };

    const handleSubmitCorrection = (e: React.FormEvent) => {
      e.preventDefault();
      if (!targetDate || !targetField || !onSaveAdjustment) return;

      setIsSubmitting(true);
      setSubmitError(null);
      const time12 = convert24to12(correctedTime);
      Promise.resolve(
        onSaveAdjustment(targetDate, targetField, time12, reason, notes),
      )
        .then(() => {
          if (mountedRef.current) {
            setShowSuccess(true);
          }
        })
        .catch((err) => {
          if (mountedRef.current) {
            setSubmitError(
              err instanceof Error
                ? err.message
                : "Failed to save DTR adjustment. Please try again.",
            );
          }
        })
        .finally(() => {
          if (mountedRef.current) {
            setIsSubmitting(false);
          }
        });
    };

    const firstInSlotKey = React.useMemo(
      () => schedule.slots.find((s) => s.type === "in")?.key,
      [schedule.slots],
    );

    const lastOutSlotKey = React.useMemo(
      () => [...schedule.slots].reverse().find((s) => s.type === "out")?.key,
      [schedule.slots],
    );

    const stats = React.useMemo(() => {
      let daysWorked = 0;
      let totalLates = 0;
      let totalLatesCount = 0;
      let totalUnderTime = 0;
      let totalUnderTimeCount = 0;
      let totalLeaves = 0;
      let totalAbsents = 0;
      let totalHoursRendered = 0;

      logs.forEach((log) => {
        if (
          log.status === "regular" ||
          log.status === "late" ||
          log.status === "undertime"
        ) {
          daysWorked++;
        }
        if (log.status === "leave") {
          totalLeaves++;
        }
        if (log.status === "absent") {
          totalAbsents++;
        }

        let dayHours = computeDayHours(log, schedule);
        if (log.overtimeIn && log.overtimeOut) {
          const otIn = toMinutes(convert12to24(log.overtimeIn));
          const otOut = toMinutes(convert12to24(log.overtimeOut));
          let otDiff = otOut - otIn;
          if (otDiff < 0) otDiff += 24 * 60;
          dayHours += otDiff / 60;
        }

        if (log.tardinessMinutes) {
          totalLates += log.tardinessMinutes;
          totalLatesCount++;
        }
        if (log.undertimeMinutes) {
          totalUnderTime += log.undertimeMinutes;
          totalUnderTimeCount++;
        }

        totalHoursRendered += Math.max(0, dayHours);
      });

      return {
        daysWorked,
        totalHours: totalHoursRendered.toFixed(1),
        totalLates,
        totalLatesCount,
        totalUnderTime,
        totalUnderTimeCount,
        totalLeaves,
        totalAbsents,
      };
    }, [logs, schedule]);

    const hasAdjustment = Boolean(onFileAdjustment || onSaveAdjustment);

    const renderTimeCell = (
      date: string,
      time?: string,
      slotKey: string = "in",
      isWeekendOrHoliday: boolean = false,
    ) => {
      if (!time) {
        if (isWeekendOrHoliday) {
          return <span className="text-muted-foreground/30">-</span>;
        }

        return (
          <div className="group relative flex min-h-9 w-full items-center justify-center">
            <span className="text-xs font-semibold text-destructive/80 transition-opacity group-hover:opacity-0">
              ---
            </span>
            {hasAdjustment && (
              <button
                type="button"
                aria-label={`Request adjustment for ${slotKey} on ${date}`}
                onClick={() => handleSlotClick(date, slotKey, time)}
                className="absolute inset-0 flex items-center justify-center gap-1 rounded-md border border-primary/20 bg-primary/10 text-[10px] font-bold text-primary opacity-0 shadow-xs transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                title={`Request adjustment for ${slotKey}`}
              >
                <FileEdit className="size-3" aria-hidden="true" />
                <span>Adjust</span>
              </button>
            )}
          </div>
        );
      }

      return (
        <div className="group relative flex min-h-9 w-full items-center justify-center">
          <span className="tabular-nums text-foreground transition-opacity group-hover:opacity-30">
            {time}
          </span>
          {hasAdjustment && (
            <button
              type="button"
              aria-label={`Edit ${slotKey} log on ${date}`}
              onClick={() => handleSlotClick(date, slotKey, time)}
              className="absolute inset-0 flex items-center justify-center gap-1 rounded-md border bg-muted/80 text-[10px] font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
              title={`Edit log for ${slotKey}`}
            >
              <FileEdit className="size-3 text-primary" aria-hidden="true" />
              <span className="font-bold text-primary">Edit</span>
            </button>
          )}
        </div>
      );
    };

    return (
      <TooltipProvider>
        <Card
          ref={ref}
          className={cn("w-full overflow-hidden shadow-md", className)}
          {...props}
        >
          <CardHeader className="flex flex-col gap-4 border-b bg-muted/20 pb-4">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <UserCircle className="size-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-bold tracking-tight text-foreground">
                    {employeeName}
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground/80">
                      {position}
                    </span>
                    <span aria-hidden="true" className="text-muted-foreground/40">
                      •
                    </span>
                    <span>{department}</span>
                    <span aria-hidden="true" className="text-muted-foreground/40">
                      •
                    </span>
                    <span className="font-mono tabular-nums">
                      ID: {employeeId}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start text-nowrap md:self-center">
                <Badge
                  variant="outline"
                  className="h-8 gap-1.5 rounded-lg border-primary/20 bg-primary/5 px-3 text-xs font-semibold text-primary"
                >
                  <Calendar className="size-3.5" aria-hidden="true" />
                  <span>{month}</span>
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 lg:grid-cols-4">
              <div className="flex items-center gap-3 rounded-xl border bg-card/50 p-3">
                <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Days Worked
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    {stats.daysWorked}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      / {logs.length}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border bg-card/50 p-3">
                <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
                  <Clock className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Hours Rendered
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    {stats.totalHours}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      hrs
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border bg-card/50 p-3">
                <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Late / Undertime
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    {stats.totalLates}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      m
                    </span>
                    <span className="mx-1.5 text-muted-foreground/40">|</span>
                    {stats.totalUnderTime}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      m
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border bg-card/50 p-3">
                <div className="rounded-lg bg-rose-500/10 p-2 text-rose-600 dark:text-rose-400">
                  <FileText className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Leaves / Absences
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    {stats.totalLeaves}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      LV
                    </span>
                    <span className="mx-1.5 text-muted-foreground/40">|</span>
                    {stats.totalAbsents}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      AB
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-center text-xs">
                <thead>
                  <tr className="border-b bg-muted/50 text-[10px] font-bold tracking-wider text-muted-foreground uppercase select-none">
                    <th className="w-[100px] px-4 py-3 text-left">Date</th>
                    {schedule.slots.map((slot) => (
                      <th key={slot.key} className="border-l px-2 py-3">
                        {slot.label}
                      </th>
                    ))}
                    <th className="border-l px-2 py-3">Overtime</th>
                    <th className="w-[80px] border-l px-2 py-3">Total</th>
                    <th className="w-[150px] border-l px-4 py-3 text-right">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={schedule.slots.length + 4}
                        className="px-4 py-10 text-center text-xs text-muted-foreground"
                      >
                        No attendance logs recorded for {month}.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const { dayNum, dayOfWeek } = formatDateLabel(log.date);

                      const isWeekend = log.status === "weekend";
                      const isHoliday = log.status === "holiday";
                      const isLeave = log.status === "leave";
                      const isAbsent = log.status === "absent";
                      const isWeekendOrHoliday = isWeekend || isHoliday;

                      let rowBg = "hover:bg-muted/30 transition-colors";
                      if (isWeekend)
                        rowBg =
                          "bg-muted/30 text-muted-foreground/70 hover:bg-muted/40 transition-colors";
                      if (isHoliday)
                        rowBg =
                          "bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/10 text-foreground transition-colors";
                      if (isLeave)
                        rowBg =
                          "bg-violet-500/5 hover:bg-violet-500/10 border-violet-500/10 transition-colors";
                      if (isAbsent)
                        rowBg =
                          "bg-rose-500/5 hover:bg-rose-500/10 border-rose-500/10 transition-colors";

                      return (
                        <tr key={log.date} className={cn("group/row", rowBg)}>
                          <td className="px-4 py-2.5 text-left font-mono font-medium tabular-nums">
                            <span className="font-bold text-foreground">
                              {dayNum}
                            </span>
                            <span className="ml-2 font-sans text-[10px] text-muted-foreground/70 uppercase select-none">
                              {dayOfWeek}
                            </span>
                          </td>

                          {schedule.slots.map((slot) => {
                            const time = log.punches[slot.key];
                            const showTardiness =
                              slot.key === firstInSlotKey &&
                              Boolean(log.tardinessMinutes);
                            const showUndertime =
                              slot.key === lastOutSlotKey &&
                              Boolean(log.undertimeMinutes);

                            if (showTardiness) {
                              return (
                                <td
                                  key={slot.key}
                                  className="border-l px-2 py-1 font-mono font-bold text-amber-600 dark:text-amber-400"
                                >
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="cursor-help">
                                        {renderTimeCell(
                                          log.date,
                                          time,
                                          slot.key,
                                          isWeekendOrHoliday,
                                        )}
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent
                                      className="max-w-[200px] p-2 text-xs"
                                      side="top"
                                    >
                                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                                        Tardy / Late Clock-In
                                      </span>
                                      : {log.tardinessMinutes} minutes late.
                                    </TooltipContent>
                                  </Tooltip>
                                </td>
                              );
                            }

                            if (showUndertime) {
                              return (
                                <td
                                  key={slot.key}
                                  className="border-l px-2 py-1 font-mono font-bold text-amber-600 dark:text-amber-400"
                                >
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="cursor-help">
                                        {renderTimeCell(
                                          log.date,
                                          time,
                                          slot.key,
                                          isWeekendOrHoliday,
                                        )}
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent
                                      className="max-w-[200px] p-2 text-xs"
                                      side="top"
                                    >
                                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                                        Undertime / Early Out
                                      </span>
                                      : {log.undertimeMinutes} minutes
                                      undertime.
                                    </TooltipContent>
                                  </Tooltip>
                                </td>
                              );
                            }

                            return (
                              <td
                                key={slot.key}
                                className="border-l px-2 py-1 font-mono"
                              >
                                {renderTimeCell(
                                  log.date,
                                  time,
                                  slot.key,
                                  isWeekendOrHoliday,
                                )}
                              </td>
                            );
                          })}

                          <td className="border-l px-2 py-1 font-mono tabular-nums">
                            {log.overtimeIn && log.overtimeOut ? (
                              <span className="font-medium text-blue-600 dark:text-blue-400">
                                {log.overtimeIn} - {log.overtimeOut}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/30">
                                -
                              </span>
                            )}
                          </td>

                          <td className="border-l px-2 py-2.5 font-mono font-semibold tabular-nums">
                            {!isWeekendOrHoliday && !isLeave && !isAbsent ? (
                              <span>
                                {computeDayHours(log, schedule).toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/30">
                                -
                              </span>
                            )}
                          </td>

                          <td className="border-l px-4 py-2.5 text-right">
                            {isHoliday && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge
                                    variant="outline"
                                    className="cursor-help rounded-md border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400"
                                  >
                                    Holiday
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent side="left">
                                  <span className="font-bold">
                                    {log.holidayName}
                                  </span>{" "}
                                  (Paid Legal Holiday)
                                </TooltipContent>
                              </Tooltip>
                            )}

                            {isWeekend && (
                              <Badge
                                variant="outline"
                                className="rounded-md border-muted-foreground/10 bg-muted/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-muted-foreground/80 uppercase"
                              >
                                Weekend
                              </Badge>
                            )}

                            {isLeave && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge
                                    variant="outline"
                                    className="cursor-help rounded-md border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-violet-700 uppercase dark:text-violet-400"
                                  >
                                    On Leave
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent side="left">
                                  <span className="font-bold">
                                    {log.leaveType}
                                  </span>{" "}
                                  - Approved leave of absence.
                                </TooltipContent>
                              </Tooltip>
                            )}

                            {isAbsent && (
                              <Badge
                                variant="destructive"
                                className="rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                              >
                                Absent
                              </Badge>
                            )}

                            {log.status === "late" && (
                              <Badge
                                variant="outline"
                                className="rounded-md border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400"
                              >
                                Late
                              </Badge>
                            )}

                            {log.status === "undertime" && (
                              <Badge
                                variant="outline"
                                className="rounded-md border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400"
                              >
                                Undertime
                              </Badge>
                            )}

                            {log.status === "regular" && (
                              <Badge
                                variant="outline"
                                className="rounded-md border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400"
                              >
                                Regular
                              </Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetContent className="flex h-full flex-col p-6 sm:max-w-md">
            {!showSuccess ? (
              <form
                onSubmit={handleSubmitCorrection}
                className="flex min-h-0 flex-1 flex-col justify-between"
              >
                <div className="flex flex-col gap-6">
                  <SheetHeader className="px-0 pt-0 pb-2">
                    <SheetTitle className="text-base font-bold tracking-tight">
                      DTR Adjustment Slip
                    </SheetTitle>
                    <SheetDescription className="text-xs">
                      File a correction request for biometric time log
                      anomalies.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="flex flex-col gap-4 pt-2">
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3 text-xs">
                      <CalendarDays
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-semibold text-muted-foreground">
                          Target Date
                        </div>
                        <div className="mt-0.5 font-bold tabular-nums text-foreground">
                          {targetDate}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold">Log Slot</span>
                      <div className="w-fit rounded-lg bg-muted px-3 py-2 font-mono text-xs font-bold text-primary uppercase select-none">
                        {schedule.slots.find((s) => s.key === targetField)
                          ?.label ?? targetField}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor={`${formId}-correctedTime`}
                        className="text-xs font-semibold"
                      >
                        Corrected Time
                      </Label>
                      <Input
                        id={`${formId}-correctedTime`}
                        type="time"
                        value={correctedTime}
                        onChange={(e) => setCorrectedTime(e.target.value)}
                        className="block h-9 w-full rounded-lg text-xs"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor={`${formId}-reasonCategory`}
                        className="text-xs font-semibold"
                      >
                        Reason Category
                      </Label>
                      <select
                        id={`${formId}-reasonCategory`}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-xs shadow-xs transition-colors file:border-0 file:bg-transparent file:text-xs file:font-medium placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="Biometric reader sync error">
                          Biometric device reader error
                        </option>
                        <option value="Forgot to log">
                          Forgot to tap / log in
                        </option>
                        <option value="Official Business (OB)">
                          Official Business / Field work
                        </option>
                        <option value="Emergency Leave extension">
                          Emergency local task
                        </option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor={`${formId}-justification`}
                        className="text-xs font-semibold"
                      >
                        Justification / Remarks
                      </Label>
                      <Textarea
                        id={`${formId}-justification`}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Explain the context of this adjustment request…"
                        className="min-h-[90px] resize-none rounded-lg text-xs"
                      />
                    </div>

                    {submitError && (
                      <p
                        role="alert"
                        className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                      >
                        {submitError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex w-full shrink-0 items-center gap-3 border-t pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsSheetOpen(false)}
                    className="h-9 flex-1 rounded-lg text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-9 flex-1 gap-1.5 rounded-lg text-xs"
                  >
                    <Check className="size-4" aria-hidden="true" />
                    <span>{isSubmitting ? "Saving…" : "Save"}</span>
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                <div className="rounded-full bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-10" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-base font-bold text-foreground">
                    Adjustment Request Filed
                  </h4>
                  <p className="max-w-[280px] text-xs leading-relaxed text-muted-foreground">
                    Your request has been routed to{" "}
                    <strong>HR Administrative Review</strong> and applied
                    locally in your feed.
                  </p>
                </div>
                <div className="w-full pt-4">
                  <Button
                    type="button"
                    onClick={() => setIsSheetOpen(false)}
                    className="h-9 w-full rounded-lg text-xs"
                  >
                    Return to Dashboard
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </TooltipProvider>
    );
  },
);

DailyTimeRecord.displayName = "DailyTimeRecord";

export const SCHEDULE_STANDARD: ScheduleConfig = {
  name: "Standard 8-5",
  slots: [
    { key: "amIn", label: "AM In", expectedTime: "08:00", type: "in" },
    { key: "amOut", label: "AM Out", expectedTime: "12:00", type: "out" },
    { key: "pmIn", label: "PM In", expectedTime: "13:00", type: "in" },
    { key: "pmOut", label: "PM Out", expectedTime: "17:00", type: "out" },
  ],
  expectedDailyHours: 8,
  breakMinutes: 60,
  tardinessGraceMinutes: 15,
};

export const SCHEDULE_STRAIGHT: ScheduleConfig = {
  name: "Straight Shift",
  slots: [
    { key: "in", label: "Time In", expectedTime: "08:00", type: "in" },
    { key: "out", label: "Time Out", expectedTime: "17:00", type: "out" },
  ],
  expectedDailyHours: 8,
  breakMinutes: 60,
  tardinessGraceMinutes: 15,
};

export const SCHEDULE_NIGHT: ScheduleConfig = {
  name: "Night Shift (10PM-6AM)",
  slots: [
    { key: "nightIn", label: "Night In", expectedTime: "22:00", type: "in" },
    {
      key: "nightOut",
      label: "Morning Out",
      expectedTime: "06:00",
      type: "out",
    },
  ],
  expectedDailyHours: 8,
  breakMinutes: 0,
  tardinessGraceMinutes: 15,
};
