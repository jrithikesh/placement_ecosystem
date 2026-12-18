"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  Menu,
  X,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { CompanyVerificationStatus } from "@/types/database";
import { RECRUITER_NAV_ITEMS } from "./recruiter-nav-config";

export interface RecruiterShellIdentity {
  recruiterName: string;
  designation: string;
  officialEmail: string;
  companyName: string | null;
  industry: string | null;
  verificationStatus: CompanyVerificationStatus;
}

interface RecruiterShellProps {
  identity: RecruiterShellIdentity;
  children: ReactNode;
}

function getVerificationPill(status: CompanyVerificationStatus) {
  if (status === "Verified") {
    return {
      icon: CheckCircle2,
      label: "Verified Employer",
      className:
        "border-[#B7C7AE]/50 bg-[#B7C7AE]/20 text-[#B7C7AE]",
    };
  }
  if (status === "Rejected") {
    return {
      icon: XCircle,
      label: "Verification Declined",
      className:
        "border-destructive/40 bg-destructive/20 text-red-200",
    };
  }
  return {
    icon: Clock,
    label: "Pending Verification",
    className:
      "border-[#C58A55]/50 bg-[#C58A55]/20 text-[#F5F2EA]",
  };
}

export function RecruiterShell({ identity, children }: RecruiterShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/recruiter/login");
    router.refresh();
  }

  const verificationPill = getVerificationPill(identity.verificationStatus);
  const StatusIcon = verificationPill.icon;

  function renderSidebar(isMobile = false) {
    return (
      <div className="flex h-full flex-col bg-[#202923] text-[#F5F2EA]">
        <div className="flex items-center justify-between border-b border-[#F5F2EA]/15 px-5 py-4">
          <Link
            href="/recruiter/dashboard"
            className="flex min-w-0 items-center gap-2.5"
          >
            <Building2 className="h-4 w-4 shrink-0 text-[#C58A55]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-[#F5F2EA]">
                INFINIX 26
              </p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B7C7]">
                Recruiter Intelligence
              </p>
            </div>
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close recruiter menu"
              className="rounded-md p-1.5 text-[#A9B7C7] transition-colors hover:bg-[#F5F2EA]/10 hover:text-[#F5F2EA]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="border-b border-[#F5F2EA]/15 px-4 py-3">
          <p className="truncate text-xs font-medium text-[#F5F2EA]">
            {identity.companyName ?? "Company Setup Incomplete"}
          </p>
          <p className="truncate text-[11px] text-[#A9B7C7]">
            {identity.industry ?? "Complete onboarding details"}
          </p>
          <div
            className={cn(
              "mt-2 inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-medium",
              verificationPill.className
            )}
          >
            <StatusIcon className="h-3 w-3 shrink-0" />
            <span>{verificationPill.label}</span>
          </div>
        </div>

        <nav
          aria-label="Recruiter portal modules"
          className="flex-1 overflow-y-auto px-3 py-4"
        >
          <p className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B7C7]">
            Talent Workspace
          </p>
          <ul className="space-y-1">
            {RECRUITER_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/recruiter/dashboard" &&
                  pathname.startsWith(`${item.href}/`));

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      if (isMobile) setMobileOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "border-[#C58A55] bg-[#F5F2EA] text-[#202923]"
                        : "border-transparent text-[#F5F2EA]/80 hover:border-[#F5F2EA]/15 hover:bg-[#F5F2EA]/10 hover:text-[#F5F2EA]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-[#C58A55]" : "text-[#A9B7C7]"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-[#F5F2EA]/15 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#F5F2EA]">
              {identity.recruiterName}
            </p>
            <p className="truncate text-xs text-[#A9B7C7]">
              {identity.designation}
            </p>
            <p className="truncate font-mono text-[11px] text-[#A9B7C7]/80">
              {identity.officialEmail}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-3 w-full justify-start gap-2 border-[#F5F2EA]/25 bg-transparent text-[#F5F2EA] hover:bg-[#F5F2EA]/10 hover:text-[#F5F2EA]"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#F5F2EA] text-[#202923]">
      <aside className="hidden w-64 shrink-0 border-r border-[#202923]/20 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Recruiter navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#202923]/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-lg">
            {renderSidebar(true)}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-[#F5F2EA]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open recruiter navigation menu"
              className="rounded-md border border-border bg-card p-2 text-foreground hover:bg-secondary"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {identity.companyName ?? "INFINIX 26 Recruiter"}
              </p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {identity.verificationStatus} Employer
              </p>
            </div>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium",
              identity.verificationStatus === "Verified"
                ? "border-[#B7C7AE] bg-[#B7C7AE]/25 text-[#202923]"
                : "border-[#C58A55] bg-[#C58A55]/15 text-[#202923]"
            )}
          >
            {identity.verificationStatus}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {identity.verificationStatus !== "Verified" && (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-start justify-between gap-3 rounded-md border border-[#C58A55]/50 bg-[#C58A55]/10 px-4 py-3 text-sm text-[#202923]"
            >
              <div>
                <p className="font-semibold">
                  Company Verification Status: {identity.verificationStatus}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Unverified employers can edit their company profile and prepare
                  Draft roles, but candidate discovery and publishing live openings
                  unlock only after company verification.
                </p>
              </div>
              <Link
                href="/recruiter/onboarding"
                className="text-xs font-medium underline underline-offset-4"
              >
                View Company Profile
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
