import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Can,
  PermissionProvider,
  RoleGuard,
} from "@/components/micto/permission-guard";

describe("PermissionGuard", () => {
  it("supports exact and wildcard permission matching", () => {
    render(
      <PermissionProvider
        permissions={["documents.*"]}
        roles={["admin", "reviewer"]}
      >
        <Can permission="documents.edit">
          <button type="button">Edit Document</button>
        </Can>
        <Can permission="payroll.approve">
          <button type="button">Approve Payroll</button>
        </Can>
        <RoleGuard roles={["admin", "reviewer"]} match="all">
          <span>Admin Panel</span>
        </RoleGuard>
      </PermissionProvider>,
    );

    expect(
      screen.getByRole("button", { name: "Edit Document" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Approve Payroll" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Admin Panel")).toBeInTheDocument();
  });

  it("disables gated children in disable mode and renders fallback in blur mode", () => {
    render(
      <PermissionProvider permissions={[]} roles={[]}>
        <Can permission="documents.delete" mode="disable">
          <button type="button">Delete</button>
        </Can>
        <RoleGuard roles="supervisor" mode="blur">
          <div>Sensitive Content</div>
        </RoleGuard>
      </PermissionProvider>,
    );

    const deleteButton = screen.getByRole("button", { name: "Delete" });
    expect(deleteButton).toBeDisabled();
    expect(deleteButton).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Restricted Access")).toBeInTheDocument();
  });
});
