"use client";

/**
 * @title Page Header
 * @description A header component for pages
 * @categories react, utility
*/
import * as React from "react"
import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react";

export interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string
  description?: string
  metaTitle?: string
  metaDescription?: string
  icon?: LucideIcon | React.ComponentType<{ className?: string }>;
}

export const PageHeader = React.forwardRef<HTMLDivElement, PageHeaderProps>(
  ({
    className,
    title,
    description,
    metaTitle,
    metaDescription,
    children,
    icon: Icon,
    ...props
  }) => {
    const titleMeta = metaTitle ?? title
    const DescriptionMeta = metaDescription ?? description

    return (
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
          className
        )}
        {...props}
      >
        <>
          <title>{titleMeta}</title>
          <meta name="description" content={DescriptionMeta} />
          <div className="space-y-1">
            {title && (
              <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
                {Icon && <Icon className="h-6 w-6 text-primary shrink-0" />}
                <span>{title}</span>
              </h1>
            )}
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
          </div>
        </>

      </div>
    )
  }


)

PageHeader.displayName = "PageHeader"
