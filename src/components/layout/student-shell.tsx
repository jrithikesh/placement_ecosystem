"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Compass, Loader2, LogOut, Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { STUDENT_NAV_ITEMS } from "./student-nav-config";

export interface StudentIdentity {
  fullName: string;
  email: string;
  department: string | null;
  graduationYear: number | null;
}

interface StudentShellProps {
  student: StudentIdentity;
  children: ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "ST";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function StudentShell({ student, children }: StudentShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  function renderSidebarContent(isMobile = false) {
    return (
      <div className="flex h-full flex-col bg-[#EFECE2] text-[#202923]">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <Link
            href="/student/dashboard"
            className="flex items-center gap-2.5 min-w-0"
          >
            <Compass className="h-4 w-4 shrink-0 text-[#C58A55]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                INFINIX 26
              </p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Placement Intelligence
              </p>
            </div>
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Student modules" className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Student Workspace
          </p>
          <ul className="space-y-1">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/student/dashboard" &&
                  pathname.startsWith(`${item.href}/`));

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      if (isMobile) {
                        setMobileOpen(false);
                      }
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                        : "border-transparent text-[#202923]/80 hover:border-border hover:bg-[#FAF8F3] hover:text-[#202923]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-[#B7C7AE]" : "text-muted-foreground"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C58A55]"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3 rounded-md border border-border bg-[#FAF8F3] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#202923] font-mono text-xs font-semibold text-[#F5F2EA]">
              {getInitials(student.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {student.fullName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {student.email}
              </p>
              {(student.department || student.graduationYear) && (
                <p className="mt-0.5 truncate font-mono text-[11px] text-[#556159]">
                  {[
                    student.department,
                    student.graduationYear
                      ? `Class of ${student.graduationYear}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-3 w-full justify-center gap-2 border-border bg-transparent text-foreground hover:bg-secondary"
          >
            {signingOut ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing out...
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" />
                Sign out
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-[#EFECE2]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-[#FAF8F3] text-foreground transition-colors hover:bg-secondary"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              INFINIX 26
            </p>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Student Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden max-w-[140px] truncate text-xs font-medium text-muted-foreground sm:inline">
            {student.fullName}
          </span>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[#202923] font-mono text-xs font-semibold text-[#F5F2EA]">
            {getInitials(student.fullName)}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Student navigation">
          <div
            className="fixed inset-0 bg-[#202923]/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border shadow-lg">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
