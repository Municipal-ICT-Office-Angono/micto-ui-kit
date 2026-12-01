import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DatePicker } from "@/components/micto/date-picker";

describe("DatePicker", () => {
  it("renders formatted value and opens calendar popover on click", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        mode="single"
        value="2026-12-01"
        placeholder="Select effective date"
      />,
    );

    const trigger = screen.getByRole("button");
    expect(trigger).toHaveTextContent("December 1st, 2026");

    await user.click(trigger);
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });
});
