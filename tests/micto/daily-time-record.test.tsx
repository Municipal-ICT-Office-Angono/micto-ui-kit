import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  DailyTimeRecord,
  SCHEDULE_STRAIGHT,
} from "@/components/micto/daily-time-record";

describe("DailyTimeRecord", () => {
  it("renders local dates accurately without timezone shift and submits adjustments", async () => {
    const user = userEvent.setup();
    const onSaveAdjustment = vi.fn().mockResolvedValue(undefined);

    render(
      <DailyTimeRecord
        employeeId="EMP-01"
        employeeName="Ana Reyes"
        department="MICTO"
        position="Analyst"
        month="October 2026"
        schedule={SCHEDULE_STRAIGHT}
        logs={[
          {
            date: "2026-10-01",
            punches: { in: "08:00 AM", out: "05:00 PM" },
            status: "regular",
          },
        ]}
        onSaveAdjustment={onSaveAdjustment}
      />,
    );

    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("Thu")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Edit in log on 2026-10-01" }),
    );

    expect(screen.getByText("DTR Adjustment Slip")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSaveAdjustment).toHaveBeenCalledWith(
      "2026-10-01",
      "in",
      "08:00 AM",
      "Biometric reader sync error",
      "",
    );
    expect(
      await screen.findByText("Adjustment Request Filed"),
    ).toBeInTheDocument();
  });
});
