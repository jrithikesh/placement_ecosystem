/**
 * Institutional palette tokens for Recharts and data visualizations.
 * Mirrors CSS custom properties defined in src/app/globals.css.
 */
export const CHART_PALETTE = {
  ivory: "#F5F2EA",
  charcoal: "#202923",
  sage: "#B7C7AE",
  amber: "#C58A55",
  slate: "#A9B7C7",
  border: "#DCD6C8",
  mutedInk: "#556159",
} as const;

export const CHART_SERIES_COLORS = [
  CHART_PALETTE.charcoal,
  CHART_PALETTE.sage,
  CHART_PALETTE.amber,
  CHART_PALETTE.slate,
] as const;
