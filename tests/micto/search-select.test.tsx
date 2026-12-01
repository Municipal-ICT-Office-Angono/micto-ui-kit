import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchSelect } from "@/components/micto/search-select";

const options = [
  { value: "mbo", label: "Budget Office" },
  { value: "micto", label: "ICT Office" },
];

describe("SearchSelect", () => {
  it("supports single and multi-select with accessible remove buttons", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SearchSelect
        multiple
        options={options}
        value={["mbo"]}
        onChange={onChange}
      />,
    );

    expect(screen.getByText("Budget Office")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Budget Office" }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("opens options list and selects an item", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SearchSelect
        options={options}
        onChange={onChange}
        placeholder="Pick office"
      />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByText("ICT Office"));

    expect(onChange).toHaveBeenCalledWith("micto");
  });
});
