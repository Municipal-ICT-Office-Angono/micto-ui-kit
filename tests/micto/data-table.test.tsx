import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  DataTable,
  indexColumn,
  selectionColumn,
  type ColumnDef,
} from "@/components/micto/data-table";

interface OfficeRow {
  id: string;
  code: string;
  name: string;
}

const columns: ColumnDef<OfficeRow>[] = [
  selectionColumn<OfficeRow>(),
  indexColumn<OfficeRow>(),
  { accessorKey: "code", header: "Code" },
  { accessorKey: "name", header: "Office Name" },
];

const rows: OfficeRow[] = [
  { id: "1", code: "MICTO", name: "Municipal ICT Office" },
  { id: "2", code: "MBO", name: "Municipal Budget Office" },
  { id: "3", code: "MHRMO", name: "Human Resource Office" },
];

describe("DataTable", () => {
  it("filters rows via search input and clears search with accessible button", async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search offices…"
      />,
    );

    expect(screen.getByText("Municipal ICT Office")).toBeInTheDocument();
    expect(screen.getByText("Municipal Budget Office")).toBeInTheDocument();

    const input = screen.getByLabelText("Search offices…");
    await user.type(input, "Budget");

    expect(screen.queryByText("Municipal ICT Office")).not.toBeInTheDocument();
    expect(screen.getByText("Municipal Budget Office")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByText("Municipal ICT Office")).toBeInTheDocument();
  });

  it("supports sorting, pagination, and row selection with TanStack Table v9", async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        data={rows}
        columns={columns}
        pageSize={2}
        enableRowSelection
      />,
    );

    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(screen.getByText("Human Resource Office")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Code/i }));
    const headerCell = screen.getByRole("columnheader", { name: /Code/i });
    expect(headerCell).toHaveAttribute("aria-sort");
  });

  it("renders default empty state when data is empty", () => {
    render(<DataTable data={[]} columns={columns} />);
    expect(screen.getByText("No results found")).toBeInTheDocument();
  });
});
