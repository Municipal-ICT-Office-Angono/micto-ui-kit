"use client";

/**
 * @title Server Pagination
 * @description A framework-agnostic pagination component supporting state callbacks, standard links, and custom router links.
 * @categories react, component
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ServerPaginationProps {
  /** The current active page number (1-indexed) */
  currentPage: number;
  /** The total number of pages */
  totalPages: number;
  /** Horizontal alignment: start | center | end */
  position?: "start" | "center" | "end";
  /** Button sizing profiles */
  size?: "default" | "sm" | "lg" | "icon";
  /** Custom CSS classes for the container */
  className?: string;

  /** Callback triggered when a page is selected. Prevents default link action when provided. */
  onPageChange?: (page: number) => void;

  /** Helper function that maps a page number to a relative URL string */
  createPageHref?: (page: number) => string;
  /** Custom routing link component (Inertia Link, React Router Link, Next.js Link, etc.) */
  LinkComponent?: React.ComponentType<{
    href: string;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
    children?: React.ReactNode;
    [key: string]: unknown;
  }>;
}

const POSITION_CLASSES = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
} as const;

const SIZE_CLASSES = {
  icon: "size-8 text-xs",
  sm: "h-7 min-w-7 px-2 text-xs",
  default: "h-9 min-w-9 px-2.5 text-sm",
  lg: "h-10 min-w-10 px-3 text-sm",
} as const;

export function ServerPagination({
  currentPage,
  totalPages,
  position = "center",
  size = "icon",
  className,
  onPageChange,
  createPageHref,
  LinkComponent,
}: ServerPaginationProps) {
  const positionClass = POSITION_CLASSES[position];
  const sizeClass = SIZE_CLASSES[size];

  const paginationRange = React.useMemo(() => {
    const siblingCount = 1;
    const totalPageNumbers = siblingCount * 2 + 5;

    if (totalPageNumbers >= totalPages) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPages - 2;

    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
      return [...leftRange, "dots", totalPages] as const;
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => totalPages - rightItemCount + i + 1,
      );
      return [1, "dots", ...rightRange] as const;
    }

    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i,
      );
      return [1, "dots", ...middleRange, "dots", totalPages] as const;
    }

    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }, [currentPage, totalPages]);

  if (totalPages <= 1) {
    return null;
  }

  const navigate = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) {
      return;
    }
    onPageChange?.(page);
  };

  const useLinks = Boolean(LinkComponent || createPageHref);
  const LinkTag = LinkComponent ?? "a";
  const getHref = (page: number) => (createPageHref ? createPageHref(page) : "#");

  const renderNavButton = ({
    page,
    disabled,
    label,
    icon: Icon,
  }: {
    page: number;
    disabled: boolean;
    label: string;
    icon: React.ElementType;
  }) => {
    if (useLinks && !disabled) {
      return (
        <LinkTag
          href={getHref(page)}
          aria-label={label}
          onClick={
            onPageChange
              ? (e: React.MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  navigate(page);
                }
              : undefined
          }
          className={cn(
            "inline-flex items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors",
            "hover:border-border hover:bg-muted hover:text-foreground",
            sizeClass,
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </LinkTag>
      );
    }

    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          "text-muted-foreground hover:border hover:border-border hover:bg-muted hover:text-foreground",
          sizeClass,
          disabled && "pointer-events-none opacity-35",
        )}
        aria-label={label}
        disabled={disabled}
        onClick={() => navigate(page)}
      >
        <Icon className="size-3.5" aria-hidden="true" />
      </Button>
    );
  };

  const renderPageButton = (page: number) => {
    const isActive = page === currentPage;

    const baseClass = cn(
      "inline-flex items-center justify-center rounded-md font-medium tabular-nums transition-colors",
      sizeClass,
      isActive
        ? "border border-border bg-muted text-foreground"
        : "text-muted-foreground hover:border hover:border-border hover:bg-muted hover:text-foreground",
    );

    if (useLinks && !isActive) {
      return (
        <LinkTag
          href={getHref(page)}
          aria-label={`Page ${page}`}
          onClick={
            onPageChange
              ? (e: React.MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  navigate(page);
                }
              : undefined
          }
          className={baseClass}
        >
          {page}
        </LinkTag>
      );
    }

    return (
      <button
        type="button"
        aria-current={isActive ? "page" : undefined}
        disabled={isActive}
        onClick={() => navigate(page)}
        className={baseClass}
      >
        {page}
      </button>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center gap-1", positionClass, className)}
    >
      {renderNavButton({
        page: 1,
        disabled: currentPage === 1,
        label: "Go to first page",
        icon: ChevronFirst,
      })}

      {renderNavButton({
        page: currentPage - 1,
        disabled: currentPage === 1,
        label: "Go to previous page",
        icon: ChevronLeft,
      })}

      <div aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />

      {paginationRange.map((item, index) => {
        if (item === "dots") {
          return (
            <span
              key={`dots-${index}`}
              className="flex size-8 items-center justify-center text-muted-foreground/50"
              aria-hidden="true"
            >
              <MoreHorizontal className="size-3.5" />
            </span>
          );
        }

        const pageNum = item;

        return (
          <React.Fragment key={`page-${pageNum}`}>
            {renderPageButton(pageNum)}
          </React.Fragment>
        );
      })}

      <div aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />

      {renderNavButton({
        page: currentPage + 1,
        disabled: currentPage === totalPages,
        label: "Go to next page",
        icon: ChevronRight,
      })}

      {renderNavButton({
        page: totalPages,
        disabled: currentPage === totalPages,
        label: "Go to last page",
        icon: ChevronLast,
      })}
    </nav>
  );
}
