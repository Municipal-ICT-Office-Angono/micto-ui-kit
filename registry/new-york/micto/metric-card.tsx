"use client";

/**
 * @title Metric Card
 * @description A KPI card that displays a primary value, a trend indicator, and an optional sparkline chart.
 * @categories react, component, micto
 */
import * as React from "react";
import { Area, AreaChart } from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export interface MetricCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  value: string | number;
  icon?: React.ElementType;
  trend?: number;
  trendLabel?: string;
  invertTrendColors?: boolean;
  chartData?: unknown[];
  chartConfig?: ChartConfig;
  chartDataKey?: string;
}

export const MetricCard = React.forwardRef<HTMLDivElement, MetricCardProps>(
  (
    {
      title,
      value,
      icon: Icon,
      trend,
      trendLabel,
      invertTrendColors = false,
      chartData,
      chartConfig,
      chartDataKey = "value",
      className,
      ...props
    },
    ref,
  ) => {
    const gradientId = React.useId().replace(/:/g, "");
    const fillId = `metric-fill-${gradientId}`;

    let trendColor = "text-muted-foreground";
    let TrendIcon: React.ElementType | null = null;

    if (trend !== undefined && trend !== 0) {
      const isPositive = trend > 0;
      const isGood = invertTrendColors ? !isPositive : isPositive;

      trendColor = isGood
        ? "text-emerald-700 dark:text-emerald-400"
        : "text-destructive";
      TrendIcon = isPositive ? TrendingUp : TrendingDown;
    }

    const hasChart = Boolean(chartData && chartData.length > 0 && chartConfig);

    return (
      <Card
        ref={ref}
        className={cn("flex flex-col overflow-hidden", className)}
        {...props}
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {Icon && (
            <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          )}
        </CardHeader>
        <CardContent
          className={cn(
            "flex flex-1 flex-col justify-between gap-4",
            hasChart && "pb-0",
          )}
        >
          <div>
            <div className="text-2xl font-bold tabular-nums">{value}</div>
            {(trend !== undefined || trendLabel) && (
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                {trend !== undefined && TrendIcon && (
                  <span
                    className={cn(
                      "flex items-center gap-1 font-medium tabular-nums",
                      trendColor,
                    )}
                  >
                    <TrendIcon className="size-3.5" aria-hidden="true" />
                    {trend > 0 ? "+" : ""}
                    {trend}%
                  </span>
                )}
                {trendLabel && <span>{trendLabel}</span>}
              </div>
            )}
          </div>

          {hasChart && chartData && chartConfig && (
            <div className="mt-4 -ml-6 h-[60px] w-[calc(100%+3rem)] border-t">
              <ChartContainer config={chartConfig} className="size-full">
                <AreaChart
                  data={chartData}
                  margin={{ top: 5, left: 0, right: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={`var(--color-${chartDataKey})`}
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="95%"
                        stopColor={`var(--color-${chartDataKey})`}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel indicator="line" />}
                  />
                  <Area
                    dataKey={chartDataKey}
                    type="monotone"
                    stroke={`var(--color-${chartDataKey})`}
                    fill={`url(#${fillId})`}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </AreaChart>
              </ChartContainer>
            </div>
          )}
        </CardContent>
      </Card>
    );
  },
);

MetricCard.displayName = "MetricCard";
