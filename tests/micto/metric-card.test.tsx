import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MetricCard } from "@/components/micto/metric-card";

describe("MetricCard", () => {
  it("renders title, value, and inverted trend indicator", () => {
    render(
      <MetricCard
        title="Pending Vouchers"
        value={14}
        trend={-12}
        trendLabel="vs last week"
        invertTrendColors
      />,
    );

    expect(screen.getByText("Pending Vouchers")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("-12%")).toBeInTheDocument();
    expect(screen.getByText("vs last week")).toBeInTheDocument();
  });
});
