import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SalaryGradeExplorer } from "@/components/micto/salary-grade-explorer";

describe("SalaryGradeExplorer", () => {
  it("computes local payroll with custom additions and supports search and export", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();

    render(
      <SalaryGradeExplorer
        activeGrade={1}
        activeStep={1}
        availableAdditions={[
          { id: "meal", label: "Meal Allowance", defaultAmount: 1000 },
        ]}
        availableDeductions={[
          { id: "coop", label: "Coop Savings", defaultAmount: 500 },
        ]}
        onExport={onExport}
      />,
    );

    await user.click(screen.getByLabelText("Meal Allowance"));
    await user.click(screen.getByLabelText("Coop Savings"));

    expect(screen.getByText("+₱1,000.00")).toBeInTheDocument();
    expect(screen.getAllByText("-₱500.00")).toHaveLength(2);

    const searchInput = screen.getByLabelText("Search salary grade");
    await user.type(searchInput, "24");
    expect(screen.getByText("SG 24")).toBeInTheDocument();
    expect(screen.queryByText("SG 01")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Export payslip" }));
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(onExport.mock.calls[0]?.[0]?.allowances).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: "Meal Allowance", amount: 1000 }),
      ]),
    );
  });
});
