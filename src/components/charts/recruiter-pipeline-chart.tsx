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
import type { JobApplicationStatus } from "@/types/database";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface RecruiterPipelineChartProps {
  pipeline: Array<{
    stage: JobApplicationStatus;
    count: number;
  }>;
}

const STAGE_COLOR: Record<JobApplicationStatus, string> = {
  Applied: CHART_PALETTE.slate,
  "Under Review": CHART_PALETTE.amber,
  Shortlisted: CHART_PALETTE.sage,
  Rejected: CHART_PALETTE.charcoal,
};

export function RecruiterPipelineChart({
  pipeline,
}: RecruiterPipelineChartProps) {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div className="flex h-60 items-center justify-center rounded-md border border-border/60 bg-secondary/20 text-xs text-muted-foreground">
        Loading hiring pipeline chart...
      </div>
    );
  }

  const total = pipeline.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-md border border-dashed border-border bg-secondary/10 px-4 text-center text-sm text-muted-foreground">
        No candidate applications recorded yet. Publish an opening or share a role to populate the pipeline.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={pipeline}
          margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
        >
          <CartesianGrid stroke={CHART_PALETTE.border} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="stage"
            tick={{ fill: CHART_PALETTE.charcoal, fontSize: 12 }}
            axisLine={{ stroke: CHART_PALETTE.border }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: CHART_PALETTE.ivory,
              borderColor: CHART_PALETTE.border,
              borderRadius: "6px",
              fontSize: "12px",
              color: CHART_PALETTE.charcoal,
            }}
          />
          <Bar dataKey="count" name="Applications" radius={[4, 4, 0, 0]} barSize={44}>
            {pipeline.map((entry) => (
              <Cell key={entry.stage} fill={STAGE_COLOR[entry.stage]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
