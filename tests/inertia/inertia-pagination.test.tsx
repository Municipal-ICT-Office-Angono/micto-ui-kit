import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InertiaPagination } from "@/components/inertia-pagination";

describe("InertiaPagination", () => {
  it("normalizes absolute Laravel URLs to relative paths and marks active page", () => {
    render(
      <InertiaPagination
        links={[
          { active: false, label: "&laquo; Previous", url: null },
          { active: false, label: "1", url: "https://lgu.example.com/users?page=1" },
          { active: true, label: "2", url: "https://lgu.example.com/users?page=2" },
          { active: false, label: "Next &raquo;", url: "https://lgu.example.com/users?page=3" },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "/users?page=1",
    );
    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: /Previous/i }),
    ).toHaveAttribute("aria-disabled", "true");
  });
});
