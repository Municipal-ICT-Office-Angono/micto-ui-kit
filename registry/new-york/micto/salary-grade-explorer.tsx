"use client";

/**
 * @title Salary Grade Explorer
 * @description A government salary grade matrix browser, payroll contribution simulator, and itemized pay slip previewer.
 * @categories react, component, micto
 */
import * as React from "react";
import {
  Search,
  Download,
  Coins,
  ShieldAlert,
  Loader2,
  Building2,
  User,
  Info,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface SalaryBreakdownItem {
  label: string;
  amount: number;
  category: "basic" | "allowance" | "statutory" | "tax" | "voluntary";
}

export interface SalaryGradeStepData {
  grade: number;
  step: number;
  basicSalary: number;
}

export interface SalaryPayrollResult {
  basicSalary: number;
  allowances: SalaryBreakdownItem[];
  deductions: SalaryBreakdownItem[];
  grossSalary: number;
  totalDeductions: number;
  netSalary: number;
}

export interface SalaryGradeExplorerProps extends React.HTMLAttributes<HTMLDivElement> {
  employeeId?: string;
  employeeName?: string;
  department?: string;
  position?: string;

  salaryGrades?: SalaryGradeStepData[];
  activeGrade?: number;
  activeStep?: number;

  availableAdditions?: Array<{
    id: string;
    label: string;
    defaultAmount: number;
  }>;
  availableDeductions?: Array<{
    id: string;
    label: string;
    defaultAmount: number;
  }>;

  payrollResult?: SalaryPayrollResult;

  onSelectionChange?: (
    grade: number,
    step: number,
    selectedAdditions: string[],
    selectedDeductions: string[],
  ) => void;

  onExport?: (payroll: SalaryPayrollResult) => void;

  isLoading?: boolean;
}

const defaultSalaryScale: SalaryGradeStepData[] = [];
for (let g = 1; g <= 24; g++) {
  const baseSalary = Math.round(13000 * Math.pow(1.075, g - 1));
  for (let s = 1; s <= 8; s++) {
    const stepSalary = Math.round(baseSalary * Math.pow(1.015, s - 1));
    defaultSalaryScale.push({
      grade: g,
      step: s,
      basicSalary: stepSalary,
    });
  }
}

const defaultAdditionsList = [
  { id: "overtime", label: "Overtime (Standard Block)", defaultAmount: 3500 },
  { id: "hazard", label: "Hazard Pay (LGU High Risk)", defaultAmount: 2000 },
  {
    id: "subsistence",
    label: "Subsistence & Laundry Allowance",
    defaultAmount: 1500,
  },
];

const defaultDeductionsList = [
  {
    id: "coop_loan",
    label: "LGU Employees Cooperative Loan",
    defaultAmount: 2500,
  },
  { id: "provident", label: "Provident Fund Contribution", defaultAmount: 1000 },
  { id: "union", label: "LGU Employees Union Dues", defaultAmount: 200 },
];

const calculateLocalPayroll = (
  basic: number,
  additions: string[],
  deductions: string[],
  availableAdditions: Array<{
    id: string;
    label: string;
    defaultAmount: number;
  }>,
  availableDeductions: Array<{
    id: string;
    label: string;
    defaultAmount: number;
  }>,
): SalaryPayrollResult => {
  const activeAdditions = availableAdditions.filter((a) =>
    additions.includes(a.id),
  );
  const activeDeductions = availableDeductions.filter((d) =>
    deductions.includes(d.id),
  );

  const allowances: SalaryBreakdownItem[] = [
    {
      label: "PERA (Personnel Economic Relief Allowance)",
      amount: 2000,
      category: "allowance",
    },
  ];
  activeAdditions.forEach((add) => {
    allowances.push({
      label: add.label,
      amount: add.defaultAmount,
      category: "allowance",
    });
  });

  const totalAllowances = allowances.reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  const grossSalary = basic + totalAllowances;

  const deductionItems: SalaryBreakdownItem[] = [];

  const gsis = Math.round(basic * 0.09);
  deductionItems.push({
    label: "GSIS Life & Retirement Insurance (9%)",
    amount: gsis,
    category: "statutory",
  });

  const phBase = Math.min(basic, 10000);
  const philhealth = Math.round(phBase * 0.025);
  deductionItems.push({
    label: "PhilHealth Health Insurance",
    amount: philhealth,
    category: "statutory",
  });

  deductionItems.push({
    label: "Pag-IBIG HDMF Contribution",
    amount: 100,
    category: "statutory",
  });

  const taxableIncome = basic - gsis - philhealth - 100;
  const birTax =
    taxableIncome > 20833
      ? Math.round((taxableIncome - 20833) * 0.15)
      : 0;
  if (birTax > 0) {
    deductionItems.push({
      label: "BIR Withholding Tax",
      amount: birTax,
      category: "tax",
    });
  }

  activeDeductions.forEach((ded) => {
    deductionItems.push({
      label: ded.label,
      amount: ded.defaultAmount,
      category: "voluntary",
    });
  });

  const totalDeductions = deductionItems.reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  const netSalary = grossSalary - totalDeductions;

  return {
    basicSalary: basic,
    allowances,
    deductions: deductionItems,
    grossSalary,
    totalDeductions,
    netSalary,
  };
};

const STEP_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const SalaryGradeExplorer = React.forwardRef<
  HTMLDivElement,
  SalaryGradeExplorerProps
>(
  (
    {
      employeeId = "EMP-2026-0812",
      employeeName = "Nehry Dedoro",
      department = "Municipal Information and Communications Technology Office (MICTO)",
      position = "Lead Systems Developer",
      salaryGrades = defaultSalaryScale,
      activeGrade = 11,
      activeStep = 1,
      availableAdditions = defaultAdditionsList,
      availableDeductions = defaultDeductionsList,
      payrollResult,
      onSelectionChange,
      onExport,
      isLoading = false,
      className,
      ...props
    },
    ref,
  ) => {
    const [selectedGrade, setSelectedGrade] =
      React.useState<number>(activeGrade);
    const [selectedStep, setSelectedStep] = React.useState<number>(activeStep);
    const [checkedAdditions, setCheckedAdditions] = React.useState<string[]>(
      [],
    );
    const [checkedDeductions, setCheckedDeductions] = React.useState<string[]>(
      [],
    );
    const [searchQuery, setSearchQuery] = React.useState("");
    const instanceId = React.useId();

    React.useEffect(() => {
      setSelectedGrade(activeGrade);
    }, [activeGrade]);

    React.useEffect(() => {
      setSelectedStep(activeStep);
    }, [activeStep]);

    const handleGradeStepChange = (grade: number, step: number) => {
      setSelectedGrade(grade);
      setSelectedStep(step);
      onSelectionChange?.(grade, step, checkedAdditions, checkedDeductions);
    };

    const handleAdditionToggle = (id: string, checked: boolean) => {
      const updated = checked
        ? [...checkedAdditions, id]
        : checkedAdditions.filter((x) => x !== id);
      setCheckedAdditions(updated);
      onSelectionChange?.(
        selectedGrade,
        selectedStep,
        updated,
        checkedDeductions,
      );
    };

    const handleDeductionToggle = (id: string, checked: boolean) => {
      const updated = checked
        ? [...checkedDeductions, id]
        : checkedDeductions.filter((x) => x !== id);
      setCheckedDeductions(updated);
      onSelectionChange?.(
        selectedGrade,
        selectedStep,
        checkedAdditions,
        updated,
      );
    };

    const activeSalaryGradeItem = salaryGrades.find(
      (s) => s.grade === selectedGrade && s.step === selectedStep,
    );
    const baseSalary = activeSalaryGradeItem
      ? activeSalaryGradeItem.basicSalary
      : 0;

    const result = React.useMemo(
      () =>
        payrollResult ??
        calculateLocalPayroll(
          baseSalary,
          checkedAdditions,
          checkedDeductions,
          availableAdditions,
          availableDeductions,
        ),
      [
        payrollResult,
        baseSalary,
        checkedAdditions,
        checkedDeductions,
        availableAdditions,
        availableDeductions,
      ],
    );

    const netPercent =
      result.grossSalary > 0
        ? Math.round((result.netSalary / result.grossSalary) * 100)
        : 0;

    const uniqueGrades = React.useMemo(() => {
      const grades = new Set<number>();
      salaryGrades.forEach((s) => grades.add(s.grade));
      return Array.from(grades).sort((a, b) => a - b);
    }, [salaryGrades]);

    const filteredGrades = React.useMemo(() => {
      if (!searchQuery) return uniqueGrades;
      const query = searchQuery.trim();
      return uniqueGrades.filter((g) => g.toString().includes(query));
    }, [uniqueGrades, searchQuery]);

    return (
      <div
        ref={ref}
        className={cn(
          "grid w-full grid-cols-1 gap-6 text-foreground lg:grid-cols-12",
          className,
        )}
        {...props}
      >
        <div className="flex flex-col gap-6 lg:col-span-7">
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="p-5 pb-3">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
                    <Building2
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>LGU Salary Standard Scale</span>
                  </h3>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Browse active Salary Standardization Law grade steps and
                    basic wages.
                  </p>
                </div>

                <div className="relative w-full sm:w-48">
                  <Search
                    className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <Input
                    placeholder="Search grade…"
                    aria-label="Search salary grade"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8.5 w-full rounded-lg border-input/60 pl-8 text-xs"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="border-t p-0">
              <div className="max-h-[360px] min-w-full overflow-y-auto">
                <Table className="relative">
                  <TableHeader className="sticky top-0 z-10 border-b bg-muted/95">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-20 px-4 py-2.5 text-left text-xs font-semibold">
                        Grade
                      </TableHead>
                      <TableHead className="w-24 px-4 py-2.5 text-center text-xs font-semibold">
                        Base (Step 1)
                      </TableHead>
                      <TableHead className="w-24 px-4 py-2.5 text-center text-xs font-semibold">
                        Max (Step 8)
                      </TableHead>
                      <TableHead className="px-4 py-2.5 text-right text-xs font-semibold">
                        Step Selector
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredGrades.map((g) => {
                      const step1 = salaryGrades.find(
                        (s) => s.grade === g && s.step === 1,
                      );
                      const step8 = salaryGrades.find(
                        (s) => s.grade === g && s.step === 8,
                      );
                      const isSelectedGrade = selectedGrade === g;

                      return (
                        <TableRow
                          key={g}
                          className={cn(
                            "group/row border-b transition-colors last:border-0 hover:bg-muted/30",
                            isSelectedGrade &&
                              "bg-primary/5 font-semibold hover:bg-primary/5",
                          )}
                        >
                          <TableCell className="px-4 py-2.5 text-left font-mono font-medium tabular-nums">
                            <span
                              className={cn(
                                "text-xs font-bold",
                                isSelectedGrade
                                  ? "text-primary"
                                  : "text-foreground",
                              )}
                            >
                              SG {String(g).padStart(2, "0")}
                            </span>
                          </TableCell>
                          <TableCell className="px-4 py-2.5 text-center font-mono text-xs tabular-nums">
                            ₱{step1 ? step1.basicSalary.toLocaleString() : "-"}
                          </TableCell>
                          <TableCell className="px-4 py-2.5 text-center font-mono text-xs tabular-nums">
                            ₱{step8 ? step8.basicSalary.toLocaleString() : "-"}
                          </TableCell>
                          <TableCell className="px-4 py-1 text-right">
                            <div className="flex max-w-full flex-wrap items-center justify-end gap-1">
                              {STEP_NUMBERS.map((s) => {
                                const activeStepItem = salaryGrades.find(
                                  (item) => item.grade === g && item.step === s,
                                );
                                const isCurrent =
                                  selectedGrade === g && selectedStep === s;

                                return (
                                  <button
                                    key={s}
                                    type="button"
                                    aria-label={
                                      activeStepItem
                                        ? `Select Salary Grade ${g} Step ${s}`
                                        : `Salary Grade ${g} Step ${s} unavailable`
                                    }
                                    aria-pressed={isCurrent}
                                    onClick={() => handleGradeStepChange(g, s)}
                                    className={cn(
                                      "flex size-6 items-center justify-center rounded-md border font-mono text-[9px] tabular-nums transition-[color,background-color,border-color,transform] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                                      isCurrent
                                        ? "scale-105 border-primary bg-primary font-bold text-primary-foreground shadow-xs"
                                        : activeStepItem
                                          ? "border-input/60 bg-background text-muted-foreground hover:border-primary/50 hover:text-primary"
                                          : "cursor-not-allowed opacity-20",
                                    )}
                                    title={
                                      activeStepItem
                                        ? `SG ${g} Step ${s}: ₱${activeStepItem.basicSalary.toLocaleString()}`
                                        : `Step ${s} unavailable`
                                    }
                                    disabled={!activeStepItem}
                                  >
                                    {s}
                                  </button>
                                );
                              })}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {filteredGrades.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-24 text-center text-xs text-muted-foreground"
                        >
                          No matching salary grades found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="rounded-xl border bg-card shadow-xs">
              <CardHeader className="p-4 pb-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Coins
                    className="size-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>Interactive Additions</span>
                </h4>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 p-4 pt-1">
                {availableAdditions.map((item) => {
                  const isChecked = checkedAdditions.includes(item.id);
                  const checkboxId = `${instanceId}-add-${item.id}`;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-2.5 transition-colors",
                        isChecked
                          ? "border-emerald-500/20 bg-emerald-500/5 text-foreground"
                          : "border-input/40 bg-background/50 text-muted-foreground",
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={isChecked}
                        onCheckedChange={(checked) =>
                          handleAdditionToggle(item.id, Boolean(checked))
                        }
                        className="mt-0.5 border-input data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500"
                      />
                      <div className="min-w-0 flex-1">
                        <Label
                          htmlFor={checkboxId}
                          className="block cursor-pointer truncate text-xs font-semibold text-foreground"
                        >
                          {item.label}
                        </Label>
                        <span className="mt-0.5 block font-mono text-[10px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                          +₱{item.defaultAmount.toLocaleString()}.00
                        </span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="rounded-xl border bg-card shadow-xs">
              <CardHeader className="p-4 pb-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <ShieldAlert
                    className="size-3.5 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <span>Voluntary Deductions</span>
                </h4>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 p-4 pt-1">
                {availableDeductions.map((item) => {
                  const isChecked = checkedDeductions.includes(item.id);
                  const checkboxId = `${instanceId}-ded-${item.id}`;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-2.5 transition-colors",
                        isChecked
                          ? "border-rose-500/20 bg-rose-500/5 text-foreground"
                          : "border-input/40 bg-background/50 text-muted-foreground",
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={isChecked}
                        onCheckedChange={(checked) =>
                          handleDeductionToggle(item.id, Boolean(checked))
                        }
                        className="mt-0.5 border-input data-[state=checked]:border-rose-500 data-[state=checked]:bg-rose-500"
                      />
                      <div className="min-w-0 flex-1">
                        <Label
                          htmlFor={checkboxId}
                          className="block cursor-pointer truncate text-xs font-semibold text-foreground"
                        >
                          {item.label}
                        </Label>
                        <span className="mt-0.5 block font-mono text-[10px] font-bold tabular-nums text-rose-700 dark:text-rose-400">
                          -₱{item.defaultAmount.toLocaleString()}.00
                        </span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="relative flex h-full min-h-[500px] flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
            {isLoading && (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/90 transition-opacity"
              >
                <Loader2
                  className="size-8 animate-spin text-primary motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Auditing scale calculations…
                </span>
              </div>
            )}

            <CardHeader className="flex flex-col gap-4 border-b bg-muted/20 p-5 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <Badge
                    variant="outline"
                    className="w-fit rounded-md border-primary/20 bg-primary/5 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-primary uppercase"
                  >
                    LGU HRIS System
                  </Badge>
                  <h3 className="mt-1 text-sm font-bold tracking-wider text-foreground uppercase">
                    Payroll Itemized Statement
                  </h3>
                </div>

                {onExport && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Export payslip"
                    onClick={() => onExport(result)}
                    className="size-8 rounded-lg border-input/60 hover:bg-muted"
                    title="Export Payslip"
                  >
                    <Download
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Button>
                )}
              </div>

              <div className="flex flex-col gap-2 border-t border-input/40 pt-3">
                <div className="flex items-center gap-2 text-xs">
                  <User
                    className="size-3.5 shrink-0 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-foreground">
                    {employeeName}
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground/30">
                    •
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                    ID: {employeeId}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-xs">
                  <Building2
                    className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <div className="leading-tight text-muted-foreground">
                    <span className="block font-medium text-foreground/80">
                      {position}
                    </span>
                    <span className="mt-0.5 block text-[10px]">
                      {department}
                    </span>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col justify-between gap-6 p-5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <h4 className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                    Gross Earnings
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between rounded-lg border border-emerald-500/10 bg-emerald-500/5 p-2 font-mono text-xs">
                      <span className="font-sans font-semibold text-foreground">
                        Basic Standard Wage
                      </span>
                      <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                        ₱{result.basicSalary.toLocaleString()}.00
                      </span>
                    </div>
                    {result.allowances.map((item, idx) => (
                      <div
                        key={`${item.label}-${idx}`}
                        className="flex items-center justify-between px-2 py-0.5 text-xs"
                      >
                        <span className="max-w-[240px] truncate text-muted-foreground">
                          {item.label}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          ₱{item.amount.toLocaleString()}.00
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-input/40 pt-3">
                  <h4 className="text-[10px] font-bold tracking-wider text-rose-700 uppercase dark:text-rose-400">
                    Government & Simulation Deductions
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    {result.deductions.map((item, idx) => {
                      const isTax = item.category === "tax";
                      const isVoluntary = item.category === "voluntary";
                      return (
                        <div
                          key={`${item.label}-${idx}`}
                          className="flex items-center justify-between px-2 py-0.5 text-xs"
                        >
                          <span className="flex max-w-[240px] items-center gap-1.5 truncate text-muted-foreground">
                            {isTax && (
                              <Badge
                                variant="outline"
                                className="rounded-sm border-rose-500/20 bg-rose-500/5 px-1 py-0 text-[7.5px] font-bold text-rose-600 uppercase dark:text-rose-400"
                              >
                                Tax
                              </Badge>
                            )}
                            {isVoluntary && (
                              <Badge
                                variant="outline"
                                className="rounded-sm border-orange-500/20 bg-orange-500/5 px-1 py-0 text-[7.5px] font-bold text-orange-600 uppercase dark:text-orange-400"
                              >
                                Loan
                              </Badge>
                            )}
                            <span className="truncate">{item.label}</span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                            -₱{item.amount.toLocaleString()}.00
                          </span>
                        </div>
                      );
                    })}

                    {result.deductions.length === 0 && (
                      <div className="pl-2 text-xs text-muted-foreground italic">
                        No active statutory or voluntary deductions.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex shrink-0 flex-col gap-4 border-t border-input/60 pt-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex flex-col gap-1 rounded-lg bg-muted/40 p-2.5">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase">
                      Gross Earnings
                    </span>
                    <span className="block font-mono font-bold tabular-nums text-foreground">
                      ₱{result.grossSalary.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 rounded-lg bg-muted/40 p-2.5">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase">
                      Total Deductions
                    </span>
                    <span className="block font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                      ₱{result.totalDeductions.toLocaleString()}.00
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:items-center">
                  <div>
                    <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                      Net Take-Home Wage
                    </span>
                    <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-primary">
                      ₱{result.netSalary.toLocaleString()}.00
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative size-10 shrink-0">
                      <svg
                        viewBox="0 0 40 40"
                        aria-hidden="true"
                        className="size-full -rotate-90 transform"
                      >
                        <circle
                          cx="20"
                          cy="20"
                          r="16"
                          className="stroke-muted"
                          strokeWidth="3.5"
                          fill="transparent"
                        />
                        <circle
                          cx="20"
                          cy="20"
                          r="16"
                          className="stroke-primary"
                          strokeWidth="3.5"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 16}
                          strokeDashoffset={
                            2 * Math.PI * 16 * (1 - netPercent / 100)
                          }
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-bold tabular-nums text-primary">
                        {netPercent}%
                      </span>
                    </div>

                    <div className="max-w-[80px] text-[10px] leading-tight text-muted-foreground">
                      Net ratio of overall gross income.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5">
                  <Info
                    className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <p className="text-[10px] leading-normal text-amber-900 dark:text-amber-300">
                    This payroll preview maps{" "}
                    <strong>
                      SG {selectedGrade} Step {selectedStep}
                    </strong>{" "}
                    dynamically. Always cross-reference with official LGU
                    accounting audits.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  },
);

SalaryGradeExplorer.displayName = "SalaryGradeExplorer";
