import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmProvider, confirmDialog } from "@/components/micto/confirm-dialog";

describe("ConfirmDialog", () => {
  it("resolves true when confirmed and supports async onConfirm", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(true);

    render(<ConfirmProvider />);

    let resultPromise!: Promise<boolean>;
    act(() => {
      resultPromise = confirmDialog({
        title: "Delete Record",
        body: "This action cannot be undone.",
        confirmText: "Delete",
        onConfirm,
      });
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Delete Record")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await expect(resultPromise).resolves.toBe(true);
  });

  it("dismisses on Escape key and invokes onCancel", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(<ConfirmProvider />);

    let resultPromise!: Promise<boolean>;
    act(() => {
      resultPromise = confirmDialog({
        title: "Discard Changes",
        body: "Unsaved changes will be lost.",
        onCancel,
      });
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    expect(onCancel).toHaveBeenCalledTimes(1);
    await expect(resultPromise).resolves.toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
