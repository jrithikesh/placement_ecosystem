import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  DsaAttemptRow,
  GitHubConnectionRow,
  GitHubImportRow,
} from "../../types/database";
import { encryptGitHubToken } from "./crypto";
import {
  runGitHubLeetSyncForStudent,
  sanitizeGitHubConnection,
} from "./sync";

interface MockDbState {
  github_connections: GitHubConnectionRow[];
  github_imports: GitHubImportRow[];
  dsa_attempts: DsaAttemptRow[];
}

function makeMockSupabase(state: MockDbState): SupabaseClient<Database> {
  let idSeq = 1;
  const nextId = () => `00000000-0000-4000-8000-${String(idSeq++).padStart(12, "0")}`;

  const from = (table: keyof MockDbState) => {
    const filters: Array<{ col: string; val: unknown }> = [];
    let pendingAction: "select" | "insert" | "update" = "select";
    let payload: Record<string, unknown> | null = null;

    const applyFilters = (rows: Array<Record<string, unknown>>) =>
      rows.filter((row) =>
        filters.every((f) => row[f.col] === f.val)
      );

    const builder = {
      select() {
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push({ col, val });
        return builder;
      },
      insert(data: Record<string, unknown>) {
        pendingAction = "insert";
        payload = data;
        return builder;
      },
      update(data: Record<string, unknown>) {
        pendingAction = "update";
        payload = data;
        return builder;
      },
      async maybeSingle() {
        const res = await exec();
        const first = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
        return { data: first, error: res.error };
      },
      async single() {
        const res = await exec();
        const first = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
        return {
          data: first,
          error: first ? res.error : { message: "Not found" },
        };
      },
      then<TResult1 = { data: unknown; error: null }, TResult2 = never>(
        onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return exec().then(onfulfilled, onrejected);
      },
    };

    async function exec(): Promise<{ data: unknown; error: null }> {
      const tableArr = state[table] as unknown as Array<Record<string, unknown>>;
      if (pendingAction === "insert" && payload) {
        const newRow = {
          id: nextId(),
          created_at: "2026-12-18T00:00:00Z",
          imported_at: "2026-12-18T00:00:00Z",
          last_updated_at: "2026-12-18T00:00:00Z",
          updated_at: "2026-12-18T00:00:00Z",
          ...payload,
        };
        tableArr.push(newRow);
        return { data: newRow, error: null };
      }

      if (pendingAction === "update" && payload) {
        const matches = applyFilters(tableArr);
        for (const row of matches) {
          Object.assign(row, payload, { updated_at: "2026-12-18T01:00:00Z" });
        }
        return { data: matches, error: null };
      }

      return { data: applyFilters(tableArr), error: null };
    }

    return builder;
  };

  return { from } as unknown as SupabaseClient<Database>;
}

describe("Stage 11 GitHub LeetSync Engine (Incremental, Deduplication & Overrides)", () => {
  it("runs initial sync, links existing manual problem without duplicate/downgrade, skips unchanged files, and preserves manual edits", async () => {
    process.env.GITHUB_TOKEN_ENCRYPTION_KEY =
      "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

    const studentId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const encryptedToken = encryptGitHubToken("ghu_test_token_secret");

    const connRow: GitHubConnectionRow = {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      student_id: studentId,
      github_user_id: 4242,
      github_username: "student-coder",
      github_profile_url: "https://github.com/student-coder",
      avatar_url: null,
      selected_repository_id: 9001,
      selected_repository_name: "student-coder/leetsync",
      selected_repository_url: "https://github.com/student-coder/leetsync",
      selected_repository_branch: "main",
      access_token_encrypted: encryptedToken,
      token_expires_at: null,
      connected_at: "2026-12-18T00:00:00Z",
      last_synced_at: null,
      sync_status: "connected",
      sync_error: null,
      last_imported_count: 0,
      updated_at: "2026-12-18T00:00:00Z",
    };

    // Sanitized view must never expose encrypted token
    const sanitized = sanitizeGitHubConnection(connRow);
    assert.ok(sanitized);
    assert.equal(
      "access_token_encrypted" in (sanitized as unknown as Record<string, unknown>),
      false
    );

    const existingManualTwoSum: DsaAttemptRow = {
      id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      student_id: studentId,
      title: "Two Sum",
      platform: "LeetCode",
      problem_url: "https://leetcode.com/problems/two-sum/",
      topic: "Arrays",
      difficulty: "Easy",
      status: "Solved",
      notes: "Manual entry",
      ai_interview_notes: null,
      solved_at: "2026-12-10",
      created_at: "2026-12-10T00:00:00Z",
      source: "manual",
      problem_slug: "two-sum",
      manual_override_fields: ["topic", "difficulty", "status"],
    };

    const dbState: MockDbState = {
      github_connections: [connRow],
      github_imports: [],
      dsa_attempts: [existingManualTwoSum],
    };

    const mockSupabase = makeMockSupabase(dbState);

    let treeEntries = [
      { path: "0001-two-sum/0001-two-sum.py", mode: "100644", type: "blob", sha: "blob-two-sum-1" },
      { path: "0001-two-sum/README.md", mode: "100644", type: "blob", sha: "blob-readme-1" },
      { path: "0053-maximum-subarray/solution.cpp", mode: "100644", type: "blob", sha: "blob-max-1" },
    ];

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url === "https://api.github.com/repos/student-coder/leetsync") {
        return new Response(
          JSON.stringify({
            id: 9001,
            name: "leetsync",
            full_name: "student-coder/leetsync",
            html_url: "https://github.com/student-coder/leetsync",
            private: false,
            default_branch: "main",
            description: "My LeetSync solutions",
            updated_at: "2026-12-18T00:00:00Z",
            owner: { login: "student-coder" },
          }),
          { status: 200 }
        );
      }

      if (url.includes("/branches/main")) {
        return new Response(
          JSON.stringify({ commit: { sha: "head-sha-1" } }),
          { status: 200 }
        );
      }

      if (url.includes("/git/trees/")) {
        return new Response(
          JSON.stringify({ tree: treeEntries, truncated: false }),
          { status: 200 }
        );
      }

      if (url.includes("/contents/0001-two-sum/README.md")) {
        return new Response(
          `<h2><a href="https://leetcode.com/problems/two-sum/">1. Two Sum</a></h2><h3>Easy</h3><p>Topics: Array, Hash Table</p>`,
          { status: 200 }
        );
      }

      if (url.includes("/contents/0053-maximum-subarray/solution.cpp")) {
        return new Response("// C++ solution without README\nclass Solution {};", {
          status: 200,
        });
      }

      if (url.includes("/commits?")) {
        return new Response(
          JSON.stringify([
            {
              sha: "file-commit-sha-1",
              commit: { committer: { date: "2026-12-15T12:00:00Z" } },
            },
          ]),
          { status: 200 }
        );
      }

      if (url === "https://leetcode.com/graphql") {
        return new Response(JSON.stringify({ data: { question: null } }), {
          status: 200,
        });
      }

      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    try {
      // 1. Initial sync: Two Sum links to existing manual attempt; Maximum Subarray creates a new GitHub record with Pending metadata
      const firstRun = await runGitHubLeetSyncForStudent({
        supabase: mockSupabase,
        studentId,
      });

      assert.equal(firstRun.status, "completed");
      assert.equal(firstRun.importedCount, 1);
      assert.equal(firstRun.updatedCount, 1);
      assert.equal(dbState.dsa_attempts.length, 2);

      const twoSumAfter = dbState.dsa_attempts.find(
        (d) => d.id === existingManualTwoSum.id
      )!;
      assert.equal(twoSumAfter.status, "Solved"); // never downgraded
      assert.equal(twoSumAfter.programming_language, "Python");
      assert.ok(twoSumAfter.source_file_url?.includes("0001-two-sum.py"));

      const maxSubAfter = dbState.dsa_attempts.find(
        (d) => d.problem_slug === "maximum-subarray"
      )!;
      assert.equal(maxSubAfter.status, "Synced from GitHub"); // never fabricated Solved
      assert.equal(maxSubAfter.difficulty, null);
      assert.equal(maxSubAfter.topic, "Metadata Pending");
      assert.equal(maxSubAfter.metadata_confidence, "pending");

      // Simulate student manually correcting Maximum Subarray's topic & difficulty
      maxSubAfter.topic = "Dynamic Programming";
      maxSubAfter.difficulty = "Medium";
      maxSubAfter.status = "Solved";
      maxSubAfter.manual_override_fields = ["topic", "difficulty", "status"];

      // 2. Subsequent sync with no changes -> skips unchanged blobs cleanly
      const secondRun = await runGitHubLeetSyncForStudent({
        supabase: mockSupabase,
        studentId,
      });
      assert.equal(secondRun.status, "no_new_problems");
      assert.equal(secondRun.importedCount, 0);
      assert.equal(secondRun.skippedUnchangedCount, 2);
      assert.equal(dbState.dsa_attempts.length, 2);

      // 3. Subsequent sync with renamed/modified solution file (same slug) preserves manual edits and avoids duplicates!
      treeEntries = [
        { path: "0001-two-sum/0001-two-sum.py", mode: "100644", type: "blob", sha: "blob-two-sum-1" },
        { path: "0001-two-sum/README.md", mode: "100644", type: "blob", sha: "blob-readme-1" },
        { path: "dp/0053-maximum-subarray/solution.cpp", mode: "100644", type: "blob", sha: "blob-max-2" },
      ];

      const thirdRun = await runGitHubLeetSyncForStudent({
        supabase: mockSupabase,
        studentId,
      });
      assert.equal(thirdRun.updatedCount, 1);
      assert.equal(thirdRun.importedCount, 0);
      assert.equal(dbState.dsa_attempts.length, 2);
      assert.equal(maxSubAfter.topic, "Dynamic Programming");
      assert.equal(maxSubAfter.difficulty, "Medium");
      assert.equal(maxSubAfter.status, "Solved");
      assert.equal(maxSubAfter.source_file_path, "dp/0053-maximum-subarray/solution.cpp");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
