import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TabbedView } from "@/components/micto/tabbed-view";

describe("TabbedView", () => {
  it("renders nothing for empty tabs", () => {
    const { container } = render(<TabbedView tabs={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("switches uncontrolled tabs and preserves keepMounted panels accurately", async () => {
    const user = userEvent.setup();

    render(
      <TabbedView
        keepMounted
        tabs={[
          { tabValue: "overview", label: "Overview", content: "Overview Body" },
          { tabValue: "logs", label: "Audit Logs", content: "Audit Body" },
        ]}
      />,
    );

    const overviewPanel = screen.getByText("Overview Body").closest("[role='tabpanel']");
    const logsPanel = screen.getByText("Audit Body").closest("[role='tabpanel']");

    expect(overviewPanel).not.toHaveClass("hidden");
    expect(logsPanel).toHaveClass("hidden");

    await user.click(screen.getByRole("tab", { name: "Audit Logs" }));

    expect(overviewPanel).toHaveClass("hidden");
    expect(logsPanel).not.toHaveClass("hidden");
  });
});
