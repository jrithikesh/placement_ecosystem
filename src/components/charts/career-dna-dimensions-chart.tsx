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
import type { CareerDnaDimension } from "@/lib/career-dna/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface CareerDnaDimensionsChartProps {
  dimensions: CareerDnaDimension[];
}

export function CareerDnaDimensionsChart({
  dimensions,
}: CareerDnaDimensionsChartProps) {
  const isClient = useIsClient();

  const chartData = dimensions.map((d) => ({
    label: d.label.replace(" Ability", "").replace(" Experience", ""),
    fullLabel: d.label,
    score: d.score ?? 0,
    hasData: d.score !== null,
    status: d.status,
  }));

  const anyMeasured = dimensions.some((d) => d.score !== null);

  return (
    <div className="rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Career DNA Dimension Profile
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Observed capability scores across the five evidence pillars
            (missing pillars shown as unmeasured)
          </p>
        </div>
      </div>

      <div className="mt-4 h-56 w-full min-w-0">
        {!anyMeasured ? (
          <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
            No Career DNA dimensions measured yet. Add projects, solved DSA
            problems, aptitude tests, or mock interviews to populate your
            profile.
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
                unit="%"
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
                      ? `${row.score}/100 (${row.status})`
                      : "Insufficient Data",
                    row.fullLabel,
                  ];
                }}
              />
              <Bar dataKey="score" radius={[0, 3, 3, 0]} barSize={18}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.fullLabel}
                    fill={
                      !entry.hasData
                        ? CHART_PALETTE.border
                        : entry.score >= 75
                        ? CHART_PALETTE.charcoal
                        : entry.score >= 50
                        ? CHART_PALETTE.sage
                        : CHART_PALETTE.amber
                    }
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
