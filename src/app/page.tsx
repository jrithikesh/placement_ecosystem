import Link from "next/link";
import { ArrowRight, Compass, Database, ShieldCheck } from "lucide-react";

const paletteTokens = [
  { name: "Warm Ivory", hex: "#F5F2EA", role: "Primary Canvas", swatchClass: "bg-[#F5F2EA]" },
  { name: "Forest Charcoal", hex: "#202923", role: "Primary Ink", swatchClass: "bg-[#202923]" },
  { name: "Sage", hex: "#B7C7AE", role: "Positive Progress", swatchClass: "bg-[#B7C7AE]" },
  { name: "Burnt Amber", hex: "#C58A55", role: "Priority Action", swatchClass: "bg-[#C58A55]" },
  { name: "Slate", hex: "#A9B7C7", role: "Secondary Meta", swatchClass: "bg-[#A9B7C7]" },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16 sm:px-10">
      <div className="border-b border-border pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          INFINIX 26 · Placement Intelligence Ecosystem
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Placement Intelligence Ecosystem
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Campus-level placement preparation and career intelligence platform
          for structured DSA tracking, project portfolios, mock interviews,
          aptitude readiness, and milestone planning.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#202923] px-5 text-sm font-medium text-[#F5F2EA] transition-opacity hover:opacity-90"
          >
            Student Sign In
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/register"
            className="inline-flex h-10 items-center rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            Register Student Account
          </Link>
          <Link
            href="/recruiter/login"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#C58A55] bg-[#C58A55]/15 px-5 text-sm font-medium text-[#202923] transition-colors hover:bg-[#C58A55]/25"
          >
            Recruiter Portal
            <ArrowRight className="h-4 w-4 text-[#C58A55]" />
          </Link>
        </div>
      </div>

      <section
        aria-label="Platform architecture"
        className="mt-8 grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Compass className="h-4 w-4 text-[#C58A55]" />
            Design System
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Editorial CSS variables, Geist typography, and shadcn/ui primitives.
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Database className="h-4 w-4 text-[#202923]" />
            Schema &amp; Validators
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Seven core PostgreSQL tables mirrored with strict TypeScript and Zod
            schemas.
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <ShieldCheck className="h-4 w-4 text-[#556159]" />
            Row-Level Security
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Per-student data isolation enforced across all tables via{" "}
            <code className="font-mono text-xs">auth.uid()</code>.
          </p>
        </div>
      </section>

      <section aria-label="Color tokens" className="mt-8">
        <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
          Institutional Palette Tokens
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {paletteTokens.map((token) => (
            <div
              key={token.name}
              className="rounded-md border border-border bg-card p-3"
            >
              <div
                className={`h-8 w-full rounded-sm border border-border ${token.swatchClass}`}
              />
              <p className="mt-2.5 text-sm font-medium text-foreground">
                {token.name}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {token.hex}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {token.role}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
