import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ServerPagination } from "@/components/micto/server-pagination";

describe("ServerPagination", () => {
  it("renders nothing when totalPages is 1 or less", () => {
    const { container } = render(
      <ServerPagination currentPage={1} totalPages={1} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("invokes onPageChange for page buttons and disables previous on page 1", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <ServerPagination
        currentPage={1}
        totalPages={5}
        onPageChange={onPageChange}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Go to first page" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Go to previous page" }),
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "3" }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    await user.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("renders anchor links when createPageHref is provided", () => {
    render(
      <ServerPagination
        currentPage={2}
        totalPages={5}
        createPageHref={(page) => `/items?page=${page}`}
      />,
    );

    const nextLink = screen.getByRole("link", { name: "Go to next page" });
    expect(nextLink).toHaveAttribute("href", "/items?page=3");

    const page4Link = screen.getByRole("link", { name: "Page 4" });
    expect(page4Link).toHaveAttribute("href", "/items?page=4");
  });

  it("renders custom LinkComponent for router integrations", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();

    function CustomLink({
      href,
      children,
      onClick,
      ...rest
    }: {
      href: string;
      children?: React.ReactNode;
      onClick?: React.MouseEventHandler<HTMLAnchorElement>;
      [key: string]: unknown;
    }) {
      return (
        <a
          href={href}
          data-custom-link="true"
          onClick={(e) => {
            e.preventDefault();
            onNavigate(href);
            onClick?.(e);
          }}
          {...rest}
        >
          {children}
        </a>
      );
    }

    render(
      <ServerPagination
        currentPage={2}
        totalPages={4}
        createPageHref={(page) => `/records?page=${page}`}
        LinkComponent={CustomLink}
      />,
    );

    const page3 = screen.getByRole("link", { name: "Page 3" });
    expect(page3).toHaveAttribute("data-custom-link", "true");
    await user.click(page3);
    expect(onNavigate).toHaveBeenCalledWith("/records?page=3");
  });
});
