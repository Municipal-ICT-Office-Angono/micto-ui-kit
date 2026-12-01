import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SampleCard } from "@/components/micto/sample-card";

describe("SampleCard", () => {
  it("renders title, description, and children without stray placeholder text", () => {
    render(
      <SampleCard title="Citizen Charter" description="Service standards">
        <p>Processing time: 15 minutes</p>
      </SampleCard>,
    );

    expect(screen.getByText("Citizen Charter")).toBeInTheDocument();
    expect(screen.getByText("Service standards")).toBeInTheDocument();
    expect(screen.getByText("Processing time: 15 minutes")).toBeInTheDocument();
    expect(screen.queryByText(/Hello World/i)).not.toBeInTheDocument();
  });
});
