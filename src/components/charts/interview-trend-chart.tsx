"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { InterviewTrendPoint } from "@/lib/analytics/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface InterviewTrendChartProps {
  trend: InterviewTrendPoint[];
  averageOverallScore: number | null;
}

export function InterviewTrendChart({
  trend,
  averageOverallScore,
}: InterviewTrendChartProps) {
  const isClient = useIsClient();

  return (
    <div className="flex h-full flex-col justify-between rounded-md border border-border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Mock Interview Performance Trend
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Overall, Problem Solving, and Communication rubric scores
            </p>
          </div>
          <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
            Avg: {averageOverallScore !== null ? `${averageOverallScore}/100` : "—"}
          </span>
        </div>

        <div className="mt-4 h-64 w-full min-w-0">
          {trend.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
              Log mock interview sessions to plot score progression across
              rounds.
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
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FAF8F3",
                    borderColor: CHART_PALETTE.border,
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: CHART_PALETTE.charcoal,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line
                  type="monotone"
                  dataKey="overallScore"
                  name="Overall"
                  stroke={CHART_PALETTE.charcoal}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: CHART_PALETTE.charcoal }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="problemSolving"
                  name="Problem Solving"
                  stroke={CHART_PALETTE.amber}
                  strokeWidth={1.75}
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="communication"
                  name="Communication"
                  stroke={CHART_PALETTE.slate}
                  strokeWidth={1.75}
                  dot={{ r: 3 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
