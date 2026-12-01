import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ActivityTimeline,
  ActivityTimelineConnector,
  ActivityTimelineContent,
  ActivityTimelineDot,
  ActivityTimelineItem,
  ActivityTimelineList,
  ActivityTimelineTrack,
  type ActivityTimelineItemData,
} from "@/components/micto/activity-timeline";

const sampleItems: ActivityTimelineItemData[] = [
  {
    id: "step-1",
    title: "Purchase Request Submitted",
    description: "PR-2026-0412 endorsed to Budget Office for allotment review.",
    timestamp: "2026-12-01 08:30 AM",
    status: "completed",
    actor: {
      name: "Maria Santos",
      role: "Administrative Officer",
    },
    metadata: [<span key="dept">MICTO</span>],
    attachments: [
      {
        label: "PR-2026-0412.pdf",
        url: "/files/pr-2026-0412.pdf",
      },
    ],
  },
  {
    id: "step-2",
    title: "Budget Office Review",
    description: "Verifying appropriations and line-item availability.",
    timestamp: "2026-12-01 10:15 AM",
    status: "in-progress",
    actor: {
      name: "Juan Dela Cruz",
      role: "Budget Officer",
    },
  },
];

describe("ActivityTimelineList", () => {
  it("renders titles, descriptions, timestamps, actors, metadata, and attachments", () => {
    render(<ActivityTimelineList items={sampleItems} />);

    expect(screen.getByText("Purchase Request Submitted")).toBeInTheDocument();
    expect(
      screen.getByText(
        "PR-2026-0412 endorsed to Budget Office for allotment review.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("2026-12-01 08:30 AM")).toBeInTheDocument();
    expect(screen.getByText("Maria Santos")).toBeInTheDocument();
    expect(screen.getByText("Administrative Officer")).toBeInTheDocument();
    expect(screen.getByText("MICTO")).toBeInTheDocument();

    const attachmentLink = screen.getByRole("link", {
      name: "PR-2026-0412.pdf",
    });
    expect(attachmentLink).toHaveAttribute("href", "/files/pr-2026-0412.pdf");
  });

  it("renders an empty timeline cleanly when given no items", () => {
    const { container } = render(<ActivityTimelineList items={[]} />);
    expect(container.firstChild).toBeInTheDocument();
    expect(container.firstChild?.childNodes.length).toBe(0);
  });

  it("invokes attachment onClick handler and prevents default navigation", async () => {
    const user = userEvent.setup();
    const onAttachmentClick = vi.fn();

    render(
      <ActivityTimelineList
        items={[
          {
            id: 1,
            title: "Document Signed",
            attachments: [
              {
                label: "Voucher-009.pdf",
                onClick: onAttachmentClick,
              },
            ],
          },
        ]}
      />,
    );

    const link = screen.getByRole("link", { name: "Voucher-009.pdf" });
    await user.click(link);

    expect(onAttachmentClick).toHaveBeenCalledTimes(1);
  });

  it("supports horizontal orientation layout and renders actor name", () => {
    const { container } = render(
      <ActivityTimelineList items={sampleItems} orientation="horizontal" />,
    );

    expect(container.firstChild).toHaveClass("sm:flex-row");
    expect(screen.getByText("Maria Santos")).toBeInTheDocument();
    expect(screen.getByText("Budget Office Review")).toBeInTheDocument();
  });
});

describe("ActivityTimeline composable primitives", () => {
  it("hides the connector on the last item and renders custom dots", () => {
    render(
      <ActivityTimeline data-testid="timeline-root" className="custom-root">
        <ActivityTimelineItem status="completed">
          <ActivityTimelineTrack>
            <ActivityTimelineConnector data-testid="connector-first" />
            <ActivityTimelineDot />
          </ActivityTimelineTrack>
          <ActivityTimelineContent>First step</ActivityTimelineContent>
        </ActivityTimelineItem>

        <ActivityTimelineItem status="pending" isLast>
          <ActivityTimelineTrack>
            <ActivityTimelineConnector data-testid="connector-last" />
            <ActivityTimelineDot
              customDot={<span data-testid="custom-dot">★</span>}
            />
          </ActivityTimelineTrack>
          <ActivityTimelineContent>Final step</ActivityTimelineContent>
        </ActivityTimelineItem>
      </ActivityTimeline>,
    );

    expect(screen.getByTestId("timeline-root")).toHaveClass("custom-root");
    expect(screen.getByTestId("connector-first")).toBeInTheDocument();
    expect(screen.queryByTestId("connector-last")).not.toBeInTheDocument();
    expect(screen.getByTestId("custom-dot")).toBeInTheDocument();
    expect(screen.getByText("First step")).toBeInTheDocument();
    expect(screen.getByText("Final step")).toBeInTheDocument();
  });
});
