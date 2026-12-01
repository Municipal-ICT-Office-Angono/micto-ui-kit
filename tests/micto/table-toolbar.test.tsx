import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TableToolbar } from "@/components/micto/table-toolbar";

describe("TableToolbar", () => {
  it("switches to bulk actions and clears selection in inline mode", async () => {
    const user = userEvent.setup();
    const onClearSelection = vi.fn();

    render(
      <TableToolbar
        selectedCount={3}
        onClearSelection={onClearSelection}
        search={<input aria-label="Search records" />}
        bulkActions={<button type="button">Archive Selected</button>}
      />,
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Archive Selected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });

  it("calls onResetFilters in floating variant filter popover", async () => {
    const user = userEvent.setup();
    const onResetFilters = vi.fn();

    render(
      <TableToolbar
        variant="floating"
        activeFiltersCount={2}
        onResetFilters={onResetFilters}
        filters={<div>Department Filter</div>}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Filters/i }));
    const resetButton = await screen.findByRole("button", { name: "Reset" });
    await user.click(resetButton);

    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});
