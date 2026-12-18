"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Github,
  Loader2,
  RefreshCw,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import type { GitHubRepositorySummary } from "@/lib/github/client";
import type {
  PublicGitHubConnection,
  SyncExecutionResult,
} from "@/lib/github/sync";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface GitHubLeetSyncPanelProps {
  initialConnection: PublicGitHubConnection | null;
  oauthConfigured: boolean;
  metadataPendingCount: number;
  callbackBanner: { type: "error" | "success"; message: string } | null;
  onSyncCompleted: () => Promise<void>;
}

function getStatusBadge(
  connection: PublicGitHubConnection | null,
  isSyncing: boolean
): { label: string; className: string } {
  if (!connection) {
    return {
      label: "Not Connected",
      className: "border-border bg-muted text-muted-foreground",
    };
  }
  if (isSyncing || connection.sync_status === "syncing") {
    return {
      label: "Syncing",
      className: "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]",
    };
  }
  switch (connection.sync_status) {
    case "completed":
      return {
        label: "Sync Completed",
        className: "border-[#B7C7AE] bg-[#B7C7AE]/40 text-[#202923]",
      };
    case "no_new_problems":
      return {
        label: "No New Problems",
        className: "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]",
      };
    case "failed":
      return {
        label: "Sync Failed",
        className: "border-destructive/50 bg-destructive/10 text-destructive",
      };
    default:
      return {
        label: "Connected",
        className: "border-[#B7C7AE] bg-[#B7C7AE]/30 text-[#202923]",
      };
  }
}

export function GitHubLeetSyncPanel({
  initialConnection,
  oauthConfigured,
  metadataPendingCount,
  callbackBanner,
  onSyncCompleted,
}: GitHubLeetSyncPanelProps) {
  const router = useRouter();
  const [connection, setConnection] = useState<PublicGitHubConnection | null>(
    initialConnection
  );
  const [repositories, setRepositories] = useState<GitHubRepositorySummary[]>(
    []
  );
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [changingRepo, setChangingRepo] = useState(
    Boolean(initialConnection && !initialConnection.selected_repository_id)
  );
  const [selectedRepoFullName, setSelectedRepoFullName] = useState<string>(
    initialConnection?.selected_repository_name ?? ""
  );
  const [selectingRepo, setSelectingRepo] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [lastSyncBanner, setLastSyncBanner] = useState<string | null>(null);

  async function loadRepositories() {
    setLoadingRepos(true);
    try {
      const res = await apiFetch<GitHubRepositorySummary[]>(
        "/api/github/repositories"
      );
      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to load GitHub repositories.");
        return;
      }
      setRepositories(res.data);
      if (!selectedRepoFullName && res.data.length > 0) {
        const likelyLeet = res.data.find((r) =>
          /leet|dsa|algo/i.test(r.name)
        );
        setSelectedRepoFullName((likelyLeet ?? res.data[0]).full_name);
      }
    } finally {
      setLoadingRepos(false);
    }
  }

  useEffect(() => {
    if (connection && !connection.selected_repository_id) {
      void loadRepositories();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection?.id]);

  async function handleSelectRepository() {
    const repo = repositories.find(
      (r) => r.full_name === selectedRepoFullName
    );
    if (!repo) {
      toast.error("Please select your LeetSync repository first.");
      return;
    }

    setSelectingRepo(true);
    setLastSyncBanner(null);
    try {
      const res = await apiFetch<SyncExecutionResult>(
        "/api/github/select-repository",
        {
          method: "POST",
          body: JSON.stringify({
            repository_id: repo.id,
            full_name: repo.full_name,
          }),
        }
      );

      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to select and sync repository.");
        return;
      }

      if (res.data.connection) {
        setConnection(res.data.connection);
      }
      setChangingRepo(false);
      const summaryMsg =
        res.data.importedCount > 0
          ? `Imported ${res.data.importedCount} problem${res.data.importedCount === 1 ? "" : "s"} from ${repo.full_name}.`
          : res.data.updatedCount > 0
            ? `Updated ${res.data.updatedCount} existing solution link${res.data.updatedCount === 1 ? "" : "s"} from ${repo.full_name}.`
            : `No new solution files found in ${repo.full_name}.`;
      setLastSyncBanner(summaryMsg);
      toast.success(summaryMsg);
      await onSyncCompleted();
      router.refresh();
    } finally {
      setSelectingRepo(false);
    }
  }

  async function handleSyncNow() {
    setSyncing(true);
    setLastSyncBanner(null);
    try {
      const res = await apiFetch<SyncExecutionResult>("/api/github/sync", {
        method: "POST",
      });
      if (res.error || !res.data) {
        toast.error(res.error ?? "GitHub synchronization failed.");
        // Refresh status to show sync_error if recorded
        const statusRes = await apiFetch<{
          connection: PublicGitHubConnection | null;
        }>("/api/github/status");
        if (statusRes.data?.connection) {
          setConnection(statusRes.data.connection);
        }
        return;
      }

      if (res.data.connection) {
        setConnection(res.data.connection);
      }

      const msg =
        res.data.status === "no_new_problems"
          ? `Sync finished: No new problems (${res.data.skippedUnchangedCount} unchanged file${res.data.skippedUnchangedCount === 1 ? "" : "s"}).`
          : `Sync completed: ${res.data.importedCount} new problem${res.data.importedCount === 1 ? "" : "s"} imported, ${res.data.updatedCount} updated.`;
      setLastSyncBanner(msg);
      toast.success(msg);
      await onSyncCompleted();
      router.refresh();
    } finally {
      setSyncing(false);
    }
  }

  async function handleDisconnect() {
    setDisconnecting(true);
    try {
      const res = await apiFetch<{ disconnected: boolean }>(
        "/api/github/disconnect",
        { method: "POST" }
      );
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setConnection(null);
      setRepositories([]);
      setSelectedRepoFullName("");
      setLastSyncBanner(null);
      toast.success(
        "GitHub disconnected. Previously imported DSA records remain preserved."
      );
      router.refresh();
    } finally {
      setDisconnecting(false);
    }
  }

  const badge = getStatusBadge(connection, syncing || selectingRepo);

  return (
    <section
      aria-label="GitHub LeetSync Integration"
      className="rounded-md border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-start gap-3">
          <div className="rounded-md border border-border bg-[#202923] p-2.5 text-[#F5F2EA]">
            <Github className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">
                GitHub / LeetSync Automatic Sync
              </h2>
              <Badge variant="outline" className={badge.className}>
                {badge.label}
              </Badge>
              {metadataPendingCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-[#C58A55]/70 bg-[#C58A55]/15 text-[#202923]"
                >
                  Metadata Pending ({metadataPendingCount})
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Connect your individual GitHub account with read-only repository
              access to import and synchronize solutions from your personal
              LeetSync repository automatically.
            </p>
          </div>
        </div>

        {connection && (
          <div className="flex flex-wrap items-center gap-2">
            {connection.selected_repository_id && (
              <Button
                type="button"
                size="sm"
                disabled={syncing || selectingRepo}
                onClick={handleSyncNow}
                className="gap-1.5 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {syncing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Sync Now
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disconnecting}
              onClick={handleDisconnect}
              className="gap-1.5"
            >
              {disconnecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Unplug className="h-3.5 w-3.5" />
              )}
              Disconnect
            </Button>
          </div>
        )}
      </div>

      {callbackBanner && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-xs ${
            callbackBanner.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-[#B7C7AE] bg-[#B7C7AE]/20 text-[#202923]"
          }`}
        >
          {callbackBanner.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{callbackBanner.message}</span>
        </div>
      )}

      {!connection ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-md border border-border/80 bg-background/60 p-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              Connect your GitHub account once
            </p>
            <p className="text-xs text-muted-foreground">
              {oauthConfigured
                ? "Read-only repository metadata and file contents are used solely to detect your LeetSync solutions."
                : "GitHub App OAuth credentials (GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET, GITHUB_TOKEN_ENCRYPTION_KEY) are not configured on this server yet."}
            </p>
          </div>
          {oauthConfigured ? (
            <Button
              asChild
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <a href="/api/github/connect">
                <Github className="h-4 w-4" />
                Connect GitHub
              </a>
            </Button>
          ) : (
            <Button type="button" disabled variant="outline" className="gap-2">
              <Github className="h-4 w-4" />
              Connect GitHub (App Config Pending)
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Connected Identity & Repo Metadata Strip */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-border/80 bg-background/60 p-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Connected Account
              </p>
              <a
                href={connection.github_profile_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground underline underline-offset-4"
              >
                @{connection.github_username}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="rounded-md border border-border/80 bg-background/60 p-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                LeetSync Repository
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                {connection.selected_repository_name ? (
                  <a
                    href={connection.selected_repository_url ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 truncate text-sm font-medium text-foreground underline underline-offset-4"
                  >
                    <FolderGit2 className="h-3.5 w-3.5 text-[#C58A55]" />
                    <span className="truncate">
                      {connection.selected_repository_name}
                    </span>
                  </a>
                ) : (
                  <span className="text-xs text-[#C58A55]">
                    No repository selected yet
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setChangingRepo((prev) => !prev);
                    if (repositories.length === 0) {
                      void loadRepositories();
                    }
                  }}
                  className="text-xs font-medium text-foreground underline underline-offset-4"
                >
                  {changingRepo ? "Cancel" : "Change Repository"}
                </button>
              </div>
            </div>

            <div className="rounded-md border border-border/80 bg-background/60 p-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Last Synchronisation
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {connection.last_synced_at
                  ? new Date(connection.last_synced_at).toLocaleString()
                  : "Never synced"}
              </p>
              {connection.last_synced_at && (
                <p className="text-[11px] text-muted-foreground">
                  Last run imported {connection.last_imported_count} new problem
                  {connection.last_imported_count === 1 ? "" : "s"}
                </p>
              )}
            </div>
          </div>

          {connection.sync_status === "failed" && connection.sync_error && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{connection.sync_error}</span>
            </div>
          )}

          {lastSyncBanner && (
            <div className="flex items-start gap-2 rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 px-3.5 py-2.5 text-xs text-[#202923]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{lastSyncBanner}</span>
            </div>
          )}

          {/* Repository Selector */}
          {(changingRepo || !connection.selected_repository_id) && (
            <div className="rounded-md border border-border bg-background/70 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[240px] flex-1 space-y-1.5">
                  <p className="text-xs font-medium text-foreground">
                    Select your personal LeetSync repository
                  </p>
                  <Select
                    disabled={loadingRepos || selectingRepo}
                    value={selectedRepoFullName}
                    onValueChange={setSelectedRepoFullName}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          loadingRepos
                            ? "Loading your GitHub repositories..."
                            : "Choose repository..."
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {repositories.map((repo) => (
                        <SelectItem key={repo.id} value={repo.full_name}>
                          {repo.full_name} {repo.private ? "(Private)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loadingRepos}
                  onClick={loadRepositories}
                >
                  {loadingRepos ? "Loading..." : "Refresh Repos"}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={selectingRepo || !selectedRepoFullName}
                  onClick={handleSelectRepository}
                  className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                >
                  {selectingRepo ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    "Save Repository & Sync"
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
