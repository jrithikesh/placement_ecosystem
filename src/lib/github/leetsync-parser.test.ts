import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decryptGitHubToken,
  encryptGitHubToken,
  signGitHubOAuthState,
  verifyGitHubOAuthState,
} from "./crypto";
import {
  detectLanguageFromFilePath,
  discoverSolutionCandidates,
  normalizeProblemSlug,
  parseReadmeAndMetadata,
} from "./leetsync-parser";
import { enrichLeetSyncMetadata, METADATA_PENDING_TOPIC } from "./metadata";

describe("Stage 11 GitHub Crypto, LeetSync Parser & Metadata Enrichment", () => {
  it("1. encrypts/decrypts tokens and validates CSRF OAuth state scoped to student ID", () => {
    process.env.GITHUB_TOKEN_ENCRYPTION_KEY =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    const secret = "ghu_exampleAccessToken123456";
    const encrypted = encryptGitHubToken(secret);
    assert.notEqual(encrypted, secret);
    assert.equal(encrypted.includes(secret), false);
    assert.equal(decryptGitHubToken(encrypted), secret);

    const { state, signedCookie } = signGitHubOAuthState("student-uuid-1");
    assert.equal(
      verifyGitHubOAuthState({
        stateParam: state,
        signedCookie,
        expectedUserId: "student-uuid-1",
      }),
      true
    );

    // Reject cross-student CSRF reuse or tampered state
    assert.equal(
      verifyGitHubOAuthState({
        stateParam: state,
        signedCookie,
        expectedUserId: "student-uuid-2",
      }),
      false
    );
    assert.equal(
      verifyGitHubOAuthState({
        stateParam: "tampered",
        signedCookie,
        expectedUserId: "student-uuid-1",
      }),
      false
    );
  });

  it("2. discovers solutions across nested LeetSync layouts, multiple languages, and skips non-code files", () => {
    const candidates = discoverSolutionCandidates([
      {
        path: "0001-two-sum/README.md",
        mode: "100644",
        type: "blob",
        sha: "sha-readme-1",
      },
      {
        path: "0001-two-sum/0001-two-sum.py",
        mode: "100644",
        type: "blob",
        sha: "sha-py-1",
      },
      {
        path: "Difficulty/Medium/0053-maximum-subarray/solution.cpp",
        mode: "100644",
        type: "blob",
        sha: "sha-cpp-53",
      },
      {
        path: "121_BestTimeToBuyAndSellStock.java",
        mode: "100644",
        type: "blob",
        sha: "sha-java-121",
      },
      {
        path: "solutions/0015-3sum.ts",
        mode: "100644",
        type: "blob",
        sha: "sha-ts-15",
      },
      {
        path: "README.md",
        mode: "100644",
        type: "blob",
        sha: "sha-root-readme",
      },
    ]);

    assert.equal(candidates.length, 4);
    assert.equal(candidates[0].programmingLanguage, "Python");
    assert.equal(candidates[0].problemSlug, "two-sum");
    assert.equal(
      candidates[0].companionFiles.readmePath,
      "0001-two-sum/README.md"
    );

    assert.equal(candidates[1].programmingLanguage, "C++");
    assert.equal(candidates[1].problemSlug, "maximum-subarray");

    assert.equal(candidates[2].programmingLanguage, "Java");
    assert.equal(
      candidates[2].problemSlug,
      "best-time-to-buy-and-sell-stock"
    );

    assert.equal(candidates[3].programmingLanguage, "TypeScript");
    assert.equal(candidates[3].problemSlug, "3sum");
    assert.equal(detectLanguageFromFilePath("README.md"), null);
  });

  it("3. parses LeetSync README and companion metadata JSON conservatively", () => {
    const readmeMeta = parseReadmeAndMetadata({
      readmeContent: `
        <h2><a href="https://leetcode.com/problems/container-with-most-water/">11. Container With Most Water</a></h2>
        <h3>Medium</h3>
        <p><strong>Topics:</strong> Array, Two Pointers, Greedy</p>
      `,
    });

    assert.equal(readmeMeta.title, "Container With Most Water");
    assert.equal(readmeMeta.problemSlug, "container-with-most-water");
    assert.equal(
      readmeMeta.problemUrl,
      "https://leetcode.com/problems/container-with-most-water/"
    );
    assert.equal(readmeMeta.difficulty, "Medium");
    assert.equal(readmeMeta.hasExplicitDifficultyEvidence, true);
    assert.ok(readmeMeta.topics.includes("Array"));

    const jsonMeta = parseReadmeAndMetadata({
      metadataJsonContent: JSON.stringify({
        title: "Course Schedule",
        titleSlug: "course-schedule",
        difficulty: "InvalidDifficultyShouldBeIgnored",
        topic: "Topological Sort",
      }),
    });

    assert.equal(jsonMeta.title, "Course Schedule");
    assert.equal(jsonMeta.problemSlug, "course-schedule");
    assert.equal(jsonMeta.difficulty, null);
    assert.equal(jsonMeta.hasExplicitDifficultyEvidence, false);
  });

  it("4. marks missing external & README metadata as Metadata Pending rather than fabricating difficulty or topic", async () => {
    const slug = normalizeProblemSlug("9999-mystery-problem");
    assert.equal(slug, "mystery-problem");

    const parsed = parseReadmeAndMetadata({ readmeContent: null });
    const enriched = await enrichLeetSyncMetadata({
      inferredTitle: "Mystery Problem",
      inferredSlug: slug,
      parsedRepoMeta: parsed,
      slugCache: new Map(),
      enableExternalLookup: false,
    });

    assert.equal(enriched.difficulty, null);
    assert.equal(enriched.topic, METADATA_PENDING_TOPIC);
    assert.equal(enriched.metadataSource, "pending");
    assert.equal(enriched.metadataConfidence, "pending");
    assert.equal(enriched.problemUrl, null);
  });
});
