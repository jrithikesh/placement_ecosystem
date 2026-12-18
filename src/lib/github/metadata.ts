import type {
  DsaDifficulty,
  DsaMetadataConfidence,
  DsaMetadataSource,
} from "../../types/database";
import { formatTitleFromSlug, type ParsedReadmeOrMetadata } from "./leetsync-parser";

const TOPIC_NORMALIZATION_MAP: Record<string, string> = {
  array: "Arrays",
  arrays: "Arrays",
  "prefix sum": "Arrays",
  "sliding window": "Arrays",
  "two pointers": "Arrays",
  "hash table": "Arrays",
  string: "Strings",
  strings: "Strings",
  "linked list": "Linked Lists",
  "linked lists": "Linked Lists",
  stack: "Stacks",
  stacks: "Stacks",
  "monotonic stack": "Stacks",
  queue: "Queues",
  queues: "Queues",
  tree: "Trees",
  trees: "Trees",
  "binary tree": "Trees",
  "binary search tree": "Trees",
  trie: "Trees",
  graph: "Graphs",
  graphs: "Graphs",
  "depth-first search": "Graphs",
  "breadth-first search": "Graphs",
  "union find": "Graphs",
  "topological sort": "Graphs",
  "shortest path": "Graphs",
  "dynamic programming": "Dynamic Programming",
  memoization: "Dynamic Programming",
  greedy: "Greedy",
  "binary search": "Binary Search",
  recursion: "Recursion",
  backtracking: "Recursion",
  "divide and conquer": "Recursion",
};

export const METADATA_PENDING_TOPIC = "Metadata Pending";

export function normalizeCanonicalTopic(rawTags: string[]): string | null {
  for (const tag of rawTags) {
    const cleaned = tag.trim().toLowerCase();
    if (TOPIC_NORMALIZATION_MAP[cleaned]) {
      return TOPIC_NORMALIZATION_MAP[cleaned];
    }
  }
  const firstMeaningful = rawTags.find((t) => t.trim().length >= 2);
  return firstMeaningful ? firstMeaningful.trim().slice(0, 60) : null;
}

export interface EnrichedProblemMetadata {
  title: string;
  problemSlug: string | null;
  problemUrl: string | null;
  topic: string;
  difficulty: DsaDifficulty | null;
  metadataSource: DsaMetadataSource;
  metadataConfidence: DsaMetadataConfidence;
}

interface ExternalCatalogQuestion {
  title: string;
  titleSlug: string;
  difficulty: DsaDifficulty | null;
  topics: string[];
}

/**
 * Best-effort public LeetCode GraphQL catalog lookup by slug.
 * Uses only public problem catalog metadata (no user cookies or private endpoints),
 * enforces a strict 4s timeout, and returns null cleanly if unreachable or rate-limited.
 */
export async function fetchPublicLeetCodeMetadataBySlug(
  slug: string
): Promise<ExternalCatalogQuestion | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "INFINIX26-Placement-Intelligence",
      },
      body: JSON.stringify({
        query:
          "query questionData($titleSlug: String!) { question(titleSlug: $titleSlug) { title titleSlug difficulty topicTags { name } } }",
        variables: { titleSlug: slug },
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const json = (await response.json()) as {
      data?: {
        question?: {
          title?: string;
          titleSlug?: string;
          difficulty?: string;
          topicTags?: Array<{ name?: string }>;
        } | null;
      };
    };

    const q = json.data?.question;
    if (!q || !q.title || !q.titleSlug) {
      return null;
    }

    let difficulty: DsaDifficulty | null = null;
    if (q.difficulty === "Easy" || q.difficulty === "Medium" || q.difficulty === "Hard") {
      difficulty = q.difficulty;
    }

    const topics = (q.topicTags ?? [])
      .map((t) => t.name?.trim() ?? "")
      .filter(Boolean);

    return {
      title: q.title.trim(),
      titleSlug: q.titleSlug.trim().toLowerCase(),
      difficulty,
      topics,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function enrichLeetSyncMetadata(params: {
  inferredTitle: string;
  inferredSlug: string | null;
  parsedRepoMeta: ParsedReadmeOrMetadata;
  slugCache: Map<string, ExternalCatalogQuestion | null>;
  enableExternalLookup?: boolean;
}): Promise<EnrichedProblemMetadata> {
  const {
    inferredTitle,
    inferredSlug,
    parsedRepoMeta,
    slugCache,
    enableExternalLookup = true,
  } = params;

  const resolvedSlug = parsedRepoMeta.problemSlug ?? inferredSlug;
  let title = parsedRepoMeta.title ?? (resolvedSlug ? formatTitleFromSlug(resolvedSlug) : inferredTitle);
  let difficulty: DsaDifficulty | null = parsedRepoMeta.difficulty;
  let topic = normalizeCanonicalTopic(parsedRepoMeta.topics);
  let problemUrl =
    parsedRepoMeta.problemUrl ??
    null;

  let metadataSource: DsaMetadataSource =
    parsedRepoMeta.hasExplicitDifficultyEvidence ||
    parsedRepoMeta.hasExplicitTopicEvidence ||
    Boolean(parsedRepoMeta.problemUrl)
      ? "github_readme"
      : "github_file";
  let metadataConfidence: DsaMetadataConfidence =
    parsedRepoMeta.hasExplicitDifficultyEvidence && topic
      ? "verified"
      : "inferred";

  // Attempt external public catalog enrichment only if missing difficulty, topic, or verified URL
  if (
    enableExternalLookup &&
    resolvedSlug &&
    (!difficulty || !topic || !problemUrl)
  ) {
    let external: ExternalCatalogQuestion | null | undefined =
      slugCache.get(resolvedSlug);
    if (external === undefined) {
      external = await fetchPublicLeetCodeMetadataBySlug(resolvedSlug);
      slugCache.set(resolvedSlug, external);
    }

    if (external) {
      title = parsedRepoMeta.title ?? external.title;
      problemUrl =
        problemUrl ??
        `https://leetcode.com/problems/${external.titleSlug}/`;
      if (!difficulty && external.difficulty) {
        difficulty = external.difficulty;
      }
      if (!topic) {
        topic = normalizeCanonicalTopic(external.topics);
      }
      metadataSource = "external_api";
      metadataConfidence = difficulty && topic ? "verified" : "inferred";
    }
  }

  // Fallback explicitly to Metadata Pending rather than fabricating difficulty or topic
  if (!topic) {
    topic = METADATA_PENDING_TOPIC;
  }
  if (!difficulty && topic === METADATA_PENDING_TOPIC) {
    metadataSource = "pending";
    metadataConfidence = "pending";
  } else if (!difficulty) {
    metadataConfidence = "pending";
  }

  return {
    title,
    problemSlug: resolvedSlug,
    problemUrl,
    topic,
    difficulty,
    metadataSource,
    metadataConfidence,
  };
}
