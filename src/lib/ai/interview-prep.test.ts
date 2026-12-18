import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  interviewPrepNotesSchema,
  parseCachedInterviewPrep,
} from "../validators/interview-prep";
import { GeminiServiceError, generateDsaInterviewPrep } from "./interview-prep";
import type { DsaAttemptRow } from "../../types/database";

const sampleAttempt: DsaAttemptRow = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  student_id: "11111111-1111-4111-8111-111111111111",
  title: "Two Sum",
  platform: "LeetCode",
  problem_url: "https://leetcode.com/problems/two-sum/",
  topic: "Arrays",
  difficulty: "Easy",
  status: "Solved",
  notes: "Hash map O(n)",
  ai_interview_notes: null,
  solved_at: "2026-12-18",
  created_at: "2026-12-18T00:00:00Z",
};

const validNotes = {
  core_algorithm: {
    pattern: "Hash Map Complement Lookup",
    explanation:
      "Store visited numbers and indices in a hash map while scanning once.",
    why_it_works:
      "Checking whether target - current exists gives O(1) average lookup for the matching pair.",
    data_structures: ["Hash Map"],
    time_complexity: "O(n)",
    space_complexity: "O(n)",
  },
  alternative_approaches: [
    {
      name: "Sort + Two Pointers",
      explanation:
        "Sort value-index pairs and converge left and right pointers toward target.",
      time_complexity: "O(n log n)",
      space_complexity: "O(n)",
      trade_offs:
        "Avoids hash collisions but incurs sorting overhead and requires storing original indices.",
    },
  ],
  variations: [
    {
      title: "Two Sum on Sorted Input",
      problem_statement:
        "Find 1-based indices in an already non-decreasing array.",
      what_changes: "Input is sorted and extra space must be O(1).",
      expected_approach: "Use inward two pointers without a hash map.",
    },
    {
      title: "Count All Distinct Pairs",
      problem_statement: "Return count of unique value pairs summing to target.",
      what_changes: "Duplicates must not produce duplicate pairs.",
      expected_approach:
        "Track seen values and emitted values or skip adjacent duplicates after sorting.",
    },
    {
      title: "Two Sum Closest to Target",
      problem_statement:
        "Find two numbers whose sum is closest to target without exceeding it.",
      what_changes: "Exact equality is relaxed to an optimization objective.",
      expected_approach: "Sort and use two pointers tracking best sum <= target.",
    },
  ],
  follow_up_questions: [
    "How would you handle duplicate values without reusing the same index?",
    "What if the input array is already sorted and memory is constrained?",
    "How does your solution scale if the array does not fit in memory?",
    "What if multiple valid pairs exist and all pairs must be returned?",
    "How do hash collisions affect worst-case time complexity?",
  ],
  common_mistakes: [
    "Pre-populating the map and matching an element with itself.",
    "Returning values instead of indices.",
  ],
  edge_cases: [
    "Negative numbers and zero summing to target.",
    "Duplicate elements forming target (e.g., [3, 3], target 6).",
  ],
  interview_tips: [
    "Clarify whether indices are 0-based and whether exactly one solution is guaranteed.",
    "Compare hash map O(n) space vs sorting O(n log n) time trade-off upfront.",
  ],
};

describe("Stage 5 Interview Prep Schema & Service", () => {
  it("validates a complete structured interview preparation payload", () => {
    const parsed = interviewPrepNotesSchema.safeParse(validNotes);
    assert.equal(parsed.success, true);
    assert.ok(parseCachedInterviewPrep(validNotes) !== null);
  });

  it("treats partial legacy seed JSONB objects as a cache miss rather than valid Stage 5 notes", () => {
    const legacySeedNote = {
      time_complexity: "O(n)",
      space_complexity: "O(n)",
      follow_up: "Sorted two-pointer variant",
    };
    assert.equal(parseCachedInterviewPrep(legacySeedNote), null);
    assert.equal(parseCachedInterviewPrep(null), null);
  });

  it("rejects malformed AI payloads missing required variations or follow-ups", () => {
    const invalid = {
      ...validNotes,
      variations: validNotes.variations.slice(0, 1),
      follow_up_questions: ["Only one question"],
    };
    const parsed = interviewPrepNotesSchema.safeParse(invalid);
    assert.equal(parsed.success, false);
  });

  it("throws a clear MISSING_API_KEY error when GEMINI_API_KEY is absent", async () => {
    const original = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "";
    try {
      await assert.rejects(
        () => generateDsaInterviewPrep(sampleAttempt, { apiKey: "" }),
        (err: unknown) =>
          err instanceof GeminiServiceError &&
          err.status === 503 &&
          err.code === "MISSING_API_KEY"
      );
    } finally {
      process.env.GEMINI_API_KEY = original;
    }
  });
});
