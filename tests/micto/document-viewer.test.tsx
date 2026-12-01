import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  DocumentViewer,
  DocumentViewerCanvas,
  DocumentViewerSidebar,
  DocumentViewerToolbar,
} from "@/components/micto/document-viewer";

describe("DocumentViewer", () => {
  it("toggles sidebar, adjusts zoom, and handles Escape in fullscreen", async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn();

    render(
      <DocumentViewer
        url="https://example.com/scan.png?token=pdf"
        title="Ordinance 2026-01"
        onDownload={onDownload}
      >
        <DocumentViewerToolbar />
        <div className="flex flex-1">
          <DocumentViewerCanvas />
          <DocumentViewerSidebar>Metadata details</DocumentViewerSidebar>
        </div>
      </DocumentViewer>,
    );

    expect(screen.getByText("IMAGE")).toBeInTheDocument();
    expect(screen.getByText("Metadata details")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle info panel" }));
    expect(screen.queryByText("Metadata details")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByText("125%")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Download file" }));
    expect(onDownload).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Enter fullscreen" }));
    expect(
      screen.getByRole("button", { name: "Exit fullscreen" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.getByRole("button", { name: "Enter fullscreen" }),
    ).toBeInTheDocument();
  });
});
