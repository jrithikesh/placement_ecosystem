"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AptitudeTrendPoint } from "@/lib/analytics/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface AptitudeTrendChartProps {
  trend: AptitudeTrendPoint[];
  averageAccuracy: number | null;
  avgTimePerQuestion: number | null;
}

export function AptitudeTrendChart({
  trend,
  averageAccuracy,
  avgTimePerQuestion,
}: AptitudeTrendChartProps) {
  const isClient = useIsClient();

  return (
    <div className="flex h-full flex-col justify-between rounded-md border border-border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Aptitude Accuracy Trend
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Accuracy percentage across Quantitative, Logical, Verbal &amp;
              Mixed drills
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="rounded-sm border border-border bg-background px-2 py-0.5 text-foreground">
              Avg: {averageAccuracy !== null ? `${averageAccuracy}%` : "—"}
            </span>
            {avgTimePerQuestion !== null && (
              <span className="rounded-sm border border-border bg-background px-2 py-0.5 text-muted-foreground">
                {avgTimePerQuestion} min/q
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 h-64 w-full min-w-0">
          {trend.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
              Log aptitude tests to track accuracy progression and pacing.
            </div>
          ) : !isClient ? (
            <div className="h-full w-full animate-pulse rounded-sm bg-muted/40" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trend}
                margin={{ top: 10, right: 12, left: -18, bottom: 6 }}
              >
                <CartesianGrid
                  stroke={CHART_PALETTE.border}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_PALETTE.border }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FAF8F3",
                    borderColor: CHART_PALETTE.border,
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: CHART_PALETTE.charcoal,
                  }}
                  formatter={(value, _name, item) => {
                    const row = item.payload as AptitudeTrendPoint;
                    return [
                      `${value}% (${row.section} · ${row.correctAnswers}/${row.totalQuestions})`,
                      "Accuracy",
                    ];
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  name="Accuracy"
                  stroke={CHART_PALETTE.charcoal}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: CHART_PALETTE.sage, stroke: CHART_PALETTE.charcoal, strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
