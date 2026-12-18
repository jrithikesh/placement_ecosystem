import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Compass, ShieldCheck } from "lucide-react";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  assuranceTitle?: string;
  assuranceDescription?: string;
}

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  assuranceTitle = "Isolated Student Workspace",
  assuranceDescription = "Your DSA logs, projects, mock interviews, aptitude scores, and goals are scoped strictly to your authenticated profile.",
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-8 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
          >
            <Compass className="h-4 w-4 text-[#C58A55]" />
            <span>INFINIX 26</span>
            <span className="hidden font-mono text-xs font-normal uppercase tracking-[0.14em] text-muted-foreground sm:inline">
              · Placement Intelligence Ecosystem
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Overview
          </Link>
        </header>

        <main className="grid flex-1 items-start gap-10 py-10 lg:grid-cols-12 lg:items-center lg:py-14">
          <section className="space-y-6 lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C58A55]">
              {eyebrow}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              {subtitle}
            </p>

            <div className="space-y-3 border-t border-border pt-6">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#202923]" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {assuranceTitle}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {assuranceDescription}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 lg:pl-6">
            <div className="rounded-md border border-border bg-card p-6 sm:p-8">
              {children}
              <div className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">
                {footer}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
