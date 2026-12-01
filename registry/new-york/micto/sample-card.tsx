"use client";

/**
 * @title Sample Card
 * @description A general-purpose card container with optional title, description, and body slot.
 * @categories react, component
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export interface SampleCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
}

export const SampleCard = React.forwardRef<HTMLDivElement, SampleCardProps>(
  ({ className, title, description, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-xl border bg-card p-6 text-card-foreground shadow-sm transition-shadow hover:shadow-md",
        className,
      )}
      {...props}
    >
      {(title || description) && (
        <div className="flex flex-col gap-1.5">
          {title && (
            <h3 className="text-lg leading-none font-semibold tracking-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      )}
      {children && (
        <div className={cn((title || description) && "mt-4")}>{children}</div>
      )}
    </div>
  ),
);
SampleCard.displayName = "SampleCard";
