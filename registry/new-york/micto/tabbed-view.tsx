"use client";

/**
 * @title Tabbed View
 * @description A container component that organizes content into distinct, selectable panels, allowing users to switch between different views within the same window.
 * @categories react, component
 */
import * as React from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface TabItem {
  tabValue: string;
  label: React.ReactNode;
  content?: React.ReactNode | (() => React.ReactNode);
  icon?: React.ElementType;
  disabled?: boolean;
  className?: string;
}

export interface TabbedViewProps {
  tabs: TabItem[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  /**
   * Keeps hidden tab panels mounted in the DOM so local state (such as form inputs)
   * is preserved across switches. All tabs mount immediately when enabled.
   */
  keepMounted?: boolean;
  className?: string;
  tabListWrap?: "wrap" | "scroll";
}

export function TabbedView({
  tabs,
  defaultValue,
  value,
  onValueChange,
  keepMounted,
  className,
  tabListWrap = "scroll",
}: TabbedViewProps) {
  const initialTab = defaultValue ?? tabs[0]?.tabValue ?? "";
  const [internalValue, setInternalValue] = React.useState(initialTab);
  const activeValue = value ?? internalValue;

  const handleValueChange = React.useCallback(
    (nextValue: string) => {
      if (value === undefined) {
        setInternalValue(nextValue);
      }
      onValueChange?.(nextValue);
    },
    [onValueChange, value],
  );

  if (tabs.length === 0) {
    return null;
  }

  return (
    <Tabs
      defaultValue={initialTab}
      value={value}
      onValueChange={handleValueChange}
      className={cn(className)}
    >
      <TabsList
        className={cn(
          "h-auto! w-full items-start! justify-start!",
          tabListWrap === "wrap"
            ? "flex flex-wrap gap-1.5"
            : "scrollbar-thin flex flex-row overflow-x-auto overflow-y-hidden whitespace-nowrap",
        )}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <TabsTrigger
              key={tab.tabValue}
              value={tab.tabValue}
              disabled={tab.disabled}
              className={cn("justify-start", tab.className)}
            >
              {Icon && <Icon className="mr-2 size-4" aria-hidden="true" />}
              {tab.label}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent
          key={tab.tabValue}
          value={tab.tabValue}
          forceMount={keepMounted ? true : undefined}
          className={cn(keepMounted && activeValue !== tab.tabValue && "hidden")}
        >
          {typeof tab.content === "function" ? tab.content() : tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
