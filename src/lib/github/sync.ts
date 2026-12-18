import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  DsaAttemptInsert,
  DsaAttemptRow,
  DsaAttemptUpdate,
  GitHubConnectionRow,
  GitHubImportRow,
  GitHubSyncStatus,
} from "../../types/database";
import { decryptGitHubToken } from "./crypto";
import {
  fetchGitHubFileText,
  fetchGitHubRepositoryByFullName,
  fetchLatestFileCommitInfo,
  fetchRepositoryTree,
  GitHubApiError,
} from "./client";
import {
  discoverSolutionCandidates,
  parseReadmeAndMetadata,
} from "./leetsync-parser";
import { enrichLeetSyncMetadata } from "./metadata";

export interface PublicGitHubConnection {
  id: string;
  github_user_id: number;
  github_username: string;
  github_profile_url: string;
  avatar_url: string | null;
  selected_repository_id: number | null;
  selected_repository_name: string | null;
  selected_repository_url: string | null;
  selected_repository_branch: string | null;
  connected_at: string;
  last_synced_at: string | null;
  sync_status: GitHubSyncStatus;
  sync_error: string | null;
  last_imported_count: number;
}

export function sanitizeGitHubConnection(
  row: GitHubConnectionRow | null
): PublicGitHubConnection | null {
  if (!row || row.sync_status === "disconnected") {
    return null;
  }
  return {
    id: row.id,
    github_user_id: row.github_user_id,
    github_username: row.github_username,
    github_profile_url: row.github_profile_url,
    avatar_url: row.avatar_url,
    selected_repository_id: row.selected_repository_id,
    selected_repository_name: row.selected_repository_name,
    selected_repository_url: row.selected_repository_url,
    selected_repository_branch: row.selected_repository_branch,
    connected_at: row.connected_at,
    last_synced_at: row.last_synced_at,
    sync_status: row.sync_status,
    sync_error: row.sync_error,
    last_imported_count: row.last_imported_count,
  };
}

export interface SyncExecutionResult {
  status: "completed" | "no_new_problems";
  importedCount: number;
  updatedCount: number;
  skippedUnchangedCount: number;
  metadataPendingCount: number;
  truncatedTree: boolean;
  lastSyncedAt: string;
  connection: PublicGitHubConnection | null;
}

const MAX_FILES_PER_SYNC_BATCH = 60;

export async function runGitHubLeetSyncForStudent(params: {
  supabase: SupabaseClient<Database>;
  studentId: string;
}): Promise<SyncExecutionResult> {
  const { supabase, studentId } = params;

  const { data: conn, error: connErr } = await supabase
    .from("github_connections")
    .select("*")
    .eq("student_id", studentId)
    .maybeSingle();

  if (connErr) {
    throw new Error(connErr.message);
  }

  if (!conn || conn.sync_status === "disconnected" || !conn.access_token_encrypted) {
    throw new GitHubApiError(
      "Connect your GitHub account before running synchronization.",
      400,
      "UNAUTHORIZED"
    );
  }

  if (!conn.selected_repository_id || !conn.selected_repository_name) {
    throw new GitHubApiError(
      "Select a LeetSync repository before running synchronization.",
      400,
      "NOT_FOUND"
    );
  }

  // Mark syncing
  await supabase
    .from("github_connections")
    .update({ sync_status: "syncing", sync_error: null })
    .eq("id", conn.id)
    .eq("student_id", studentId);

  try {
    const accessToken = decryptGitHubToken(conn.access_token_encrypted);
    const repo = await fetchGitHubRepositoryByFullName(
      accessToken,
      conn.selected_repository_name
    );

    const branch = repo.default_branch || conn.selected_repository_branch || "main";
    const tree = await fetchRepositoryTree(accessToken, repo.full_name, branch);
    const candidates = discoverSolutionCandidates(tree.entries);

    const [importsRes, attemptsRes] = await Promise.all([
      supabase
        .from("github_imports")
        .select("*")
        .eq("student_id", studentId)
        .eq("repository_id", repo.id),
      supabase
        .from("dsa_attempts")
        .select("*")
        .eq("student_id", studentId),
    ]);

    const existingImports = (importsRes.data ?? []) as GitHubImportRow[];
    const existingAttempts = (attemptsRes.data ?? []) as DsaAttemptRow[];

    const importByPath = new Map(existingImports.map((i) => [i.file_path, i]));
    const importBySlug = new Map(
      existingImports
        .filter((i) => Boolean(i.problem_slug))
        .map((i) => [i.problem_slug!, i])
    );
    const attemptById = new Map(existingAttempts.map((a) => [a.id, a]));
    const manualAttemptBySlug = new Map<string, DsaAttemptRow>();
    for (const attempt of existingAttempts) {
      if ((attempt.source ?? "manual") === "manual") {
        const slug = attempt.problem_slug?.toLowerCase();
        if (slug) manualAttemptBySlug.set(slug, attempt);
      }
    }

    const readmeCache = new Map<string, string | null>();
    const metadataJsonCache = new Map<string, string | null>();
    const slugCatalogCache = new Map<
      string,
      Awaited<
        ReturnType<typeof import("./metadata").fetchPublicLeetCodeMetadataBySlug>
      >
    >();

    let importedCount = 0;
    let updatedCount = 0;
    let skippedUnchangedCount = 0;
    let metadataPendingCount = 0;
    let processedMutations = 0;

    for (const candidate of candidates) {
      const existingByPath = importByPath.get(candidate.filePath);
      const existingBySlug = candidate.problemSlug
        ? importBySlug.get(candidate.problemSlug)
        : undefined;
      const existingImport = existingByPath ?? existingBySlug;

      // Skip unchanged file if same path & same blob SHA (O(1) incremental sync)
      if (
        existingByPath &&
        existingByPath.blob_sha &&
        existingByPath.blob_sha === candidate.blobSha
      ) {
        skippedUnchangedCount += 1;
        const linked = attemptById.get(existingByPath.dsa_attempt_id);
        if (linked && linked.metadata_confidence === "pending") {
          metadataPendingCount += 1;
        }
        continue;
      }

      if (processedMutations >= MAX_FILES_PER_SYNC_BATCH) {
        break;
      }
      processedMutations += 1;

      // Fetch companion README and JSON metadata cleanly with per-sync caching
      let readmeContent: string | null = null;
      if (candidate.companionFiles.readmePath) {
        const rp = candidate.companionFiles.readmePath;
        if (!readmeCache.has(rp)) {
          readmeCache.set(
            rp,
            await fetchGitHubFileText(accessToken, repo.full_name, rp, branch)
          );
        }
        readmeContent = readmeCache.get(rp) ?? null;
      }

      let metaJsonContent: string | null = null;
      if (candidate.companionFiles.metadataJsonPath) {
        const mp = candidate.companionFiles.metadataJsonPath;
        if (!metadataJsonCache.has(mp)) {
          metadataJsonCache.set(
            mp,
            await fetchGitHubFileText(accessToken, repo.full_name, mp, branch)
          );
        }
        metaJsonContent = metadataJsonCache.get(mp) ?? null;
      }

      // Only fetch the solution file's top bytes if no README existed
      let codeContent: string | null = null;
      if (!readmeContent) {
        codeContent = await fetchGitHubFileText(
          accessToken,
          repo.full_name,
          candidate.filePath,
          branch
        );
      }

      const parsedRepoMeta = parseReadmeAndMetadata({
        readmeContent,
        metadataJsonContent: metaJsonContent,
        codeContent,
      });

      const enriched = await enrichLeetSyncMetadata({
        inferredTitle: candidate.inferredTitle,
        inferredSlug: candidate.problemSlug,
        parsedRepoMeta,
        slugCache: slugCatalogCache,
        enableExternalLookup: true,
      });

      if (
        enriched.metadataConfidence === "pending" ||
        enriched.topic === "Metadata Pending"
      ) {
        metadataPendingCount += 1;
      }

      const commitInfo = await fetchLatestFileCommitInfo(
        accessToken,
        repo.full_name,
        candidate.filePath,
        branch
      );
      const commitSha =
        commitInfo?.sha ?? tree.headCommitSha ?? candidate.blobSha;
      const encodedFileUrl = `${repo.html_url}/blob/${encodeURIComponent(branch)}/${candidate.filePath
        .split("/")
        .map((s) => encodeURIComponent(s))
        .join("/")}`;

      if (existingImport) {
        // Rename / update existing GitHub-imported DSA attempt while respecting manual_override_fields
        const existingAttempt = attemptById.get(existingImport.dsa_attempt_id);
        const overrides = new Set(existingAttempt?.manual_override_fields ?? []);

        const attemptPatch: DsaAttemptUpdate = {
          source_repository_url: repo.html_url,
          source_file_url: encodedFileUrl,
          source_file_path: candidate.filePath,
          programming_language: candidate.programmingLanguage,
          ...(enriched.problemSlug && !existingAttempt?.problem_slug
            ? { problem_slug: enriched.problemSlug }
            : {}),
        };

        if (!overrides.has("title")) {
          attemptPatch.title = enriched.title;
        }
        if (!overrides.has("topic")) {
          attemptPatch.topic = enriched.topic;
        }
        if (!overrides.has("difficulty")) {
          attemptPatch.difficulty = enriched.difficulty;
        }
        if (!overrides.has("problem_url") && enriched.problemUrl) {
          attemptPatch.problem_url = enriched.problemUrl;
        }
        if (!overrides.has("solved_at") && commitInfo?.committedDate) {
          attemptPatch.solved_at = commitInfo.committedDate;
        }
        if (!overrides.has("topic") && !overrides.has("difficulty")) {
          attemptPatch.metadata_source = enriched.metadataSource;
          attemptPatch.metadata_confidence = enriched.metadataConfidence;
        }

        await supabase
          .from("dsa_attempts")
          .update(attemptPatch)
          .eq("id", existingImport.dsa_attempt_id)
          .eq("student_id", studentId);

        await supabase
          .from("github_imports")
          .update({
            file_path: candidate.filePath,
            commit_sha: commitSha,
            blob_sha: candidate.blobSha,
            problem_slug: enriched.problemSlug,
          })
          .eq("id", existingImport.id)
          .eq("student_id", studentId);

        updatedCount += 1;
        continue;
      }

      // If student already manually logged this problem slug, link source metadata without creating a duplicate or downgrading status!
      const existingManual = enriched.problemSlug
        ? manualAttemptBySlug.get(enriched.problemSlug)
        : undefined;

      if (existingManual) {
        await supabase
          .from("dsa_attempts")
          .update({
            source_repository_url: repo.html_url,
            source_file_url: encodedFileUrl,
            source_file_path: candidate.filePath,
            programming_language: candidate.programmingLanguage,
            problem_slug: enriched.problemSlug,
          })
          .eq("id", existingManual.id)
          .eq("student_id", studentId);

        const { data: linkedImport } = await supabase
          .from("github_imports")
          .insert({
            student_id: studentId,
            repository_id: repo.id,
            file_path: candidate.filePath,
            commit_sha: commitSha,
            blob_sha: candidate.blobSha,
            problem_slug: enriched.problemSlug,
            dsa_attempt_id: existingManual.id,
          })
          .select("*")
          .single();

        if (linkedImport) {
          importByPath.set(candidate.filePath, linkedImport);
          if (enriched.problemSlug) {
            importBySlug.set(enriched.problemSlug, linkedImport);
          }
        }
        updatedCount += 1;
        continue;
      }

      // Insert brand-new GitHub-imported record cleanly (never marked Solved without verified acceptance)
      const newAttempt: DsaAttemptInsert = {
        student_id: studentId,
        title: enriched.title,
        platform: "LeetCode",
        problem_url: enriched.problemUrl,
        topic: enriched.topic,
        difficulty: enriched.difficulty,
        status: "Synced from GitHub",
        notes: `Imported from ${repo.full_name} (${candidate.filePath})`,
        solved_at: commitInfo?.committedDate ?? null,
        source: "github",
        source_repository_url: repo.html_url,
        source_file_url: encodedFileUrl,
        source_file_path: candidate.filePath,
        problem_slug: enriched.problemSlug,
        programming_language: candidate.programmingLanguage,
        metadata_source: enriched.metadataSource,
        metadata_confidence: enriched.metadataConfidence,
        verification_status: "github_solution_uploaded",
        manual_override_fields: [],
      };

      const { data: createdAttempt, error: createErr } = await supabase
        .from("dsa_attempts")
        .insert(newAttempt)
        .select("*")
        .single();

      if (createErr || !createdAttempt) {
        continue;
      }

      const { data: createdImport, error: impErr } = await supabase
        .from("github_imports")
        .insert({
          student_id: studentId,
          repository_id: repo.id,
          file_path: candidate.filePath,
          commit_sha: commitSha,
          blob_sha: candidate.blobSha,
          problem_slug: enriched.problemSlug,
          dsa_attempt_id: createdAttempt.id,
        })
        .select("*")
        .single();

      if (!impErr && createdImport) {
        importByPath.set(candidate.filePath, createdImport);
        if (enriched.problemSlug) {
          importBySlug.set(enriched.problemSlug, createdImport);
        }
        attemptById.set(createdAttempt.id, createdAttempt);
      }

      importedCount += 1;
    }

    const lastSyncedAt = new Date().toISOString();
    const finalStatus: GitHubSyncStatus =
      importedCount === 0 && updatedCount === 0 ? "no_new_problems" : "completed";

    const { data: updatedConn } = await supabase
      .from("github_connections")
      .update({
        selected_repository_id: repo.id,
        selected_repository_name: repo.full_name,
        selected_repository_url: repo.html_url,
        selected_repository_branch: branch,
        last_synced_at: lastSyncedAt,
        sync_status: finalStatus,
        sync_error: null,
        last_imported_count: importedCount,
      })
      .eq("id", conn.id)
      .eq("student_id", studentId)
      .select("*")
      .single();

    return {
      status: finalStatus === "no_new_problems" ? "no_new_problems" : "completed",
      importedCount,
      updatedCount,
      skippedUnchangedCount,
      metadataPendingCount,
      truncatedTree: tree.truncated,
      lastSyncedAt,
      connection: sanitizeGitHubConnection(updatedConn ?? conn),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "GitHub synchronization failed.";
    await supabase
      .from("github_connections")
      .update({
        sync_status: "failed",
        sync_error: message.slice(0, 400),
      })
      .eq("id", conn.id)
      .eq("student_id", studentId);

    throw err;
  }
}
