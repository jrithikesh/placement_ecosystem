"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RiskDimensionAssessment } from "@/lib/risk-recovery/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface RiskDimensionsChartProps {
  dimensions: RiskDimensionAssessment[];
}

function barColor(category: RiskDimensionAssessment["riskCategory"]): string {
  switch (category) {
    case "Low":
      return CHART_PALETTE.sage;
    case "Moderate":
      return CHART_PALETTE.slate;
    case "High":
      return CHART_PALETTE.amber;
    case "Critical":
      return CHART_PALETTE.charcoal;
    case "Insufficient Data":
      return CHART_PALETTE.border;
  }
}

export function RiskDimensionsChart({ dimensions }: RiskDimensionsChartProps) {
  const isClient = useIsClient();

  const chartData = dimensions.map((d) => ({
    label: d.label
      .replace(" Preparation", "")
      .replace(" Readiness", "")
      .replace(" & Projects", "")
      .replace(" & Consistency", ""),
    fullLabel: d.label,
    riskScore: d.riskScore ?? 0,
    hasData: d.riskScore !== null,
    riskCategory: d.riskCategory,
  }));

  const anyMeasured = dimensions.some((d) => d.riskScore !== null);

  return (
    <div className="rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Preparation Risk by Dimension
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Lower scores indicate healthier preparation; unmeasured dimensions
            remain separate
          </p>
        </div>
      </div>

      <div className="mt-4 h-60 w-full min-w-0">
        {!anyMeasured ? (
          <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
            No risk dimensions measured yet. Record initial preparation activity
            to generate risk diagnostics.
          </div>
        ) : !isClient ? (
          <div className="h-full w-full animate-pulse rounded-sm bg-muted/40" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
            >
              <CartesianGrid
                stroke={CHART_PALETTE.border}
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={136}
                tick={{ fill: CHART_PALETTE.charcoal, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(32, 41, 35, 0.05)" }}
                contentStyle={{
                  backgroundColor: "#FAF8F3",
                  borderColor: CHART_PALETTE.border,
                  borderRadius: "6px",
                  fontSize: "12px",
                  color: CHART_PALETTE.charcoal,
                }}
                formatter={(_value, _name, item) => {
                  const row = item.payload as (typeof chartData)[number];
                  return [
                    row.hasData
                      ? `${row.riskScore}/100 (${row.riskCategory} risk)`
                      : "Insufficient Data",
                    row.fullLabel,
                  ];
                }}
              />
              <Bar dataKey="riskScore" radius={[0, 3, 3, 0]} barSize={18}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.fullLabel}
                    fill={barColor(entry.riskCategory)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
