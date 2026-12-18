import type { DsaDifficulty } from "../../types/database";
import type { GitHubTreeEntry } from "./client";

const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  py: "Python",
  js: "JavaScript",
  ts: "TypeScript",
  jsx: "JavaScript",
  tsx: "TypeScript",
  java: "Java",
  cpp: "C++",
  cc: "C++",
  cxx: "C++",
  c: "C",
  cs: "C#",
  go: "Go",
  rs: "Rust",
  kt: "Kotlin",
  kts: "Kotlin",
  rb: "Ruby",
  swift: "Swift",
  scala: "Scala",
  php: "PHP",
  sql: "SQL",
};

const IGNORED_DIRECTORIES = new Set([
  ".git",
  ".github",
  ".vscode",
  ".idea",
  "node_modules",
  "__pycache__",
  "dist",
  "build",
  "target",
]);

const IGNORED_FILENAMES = new Set([
  "setup.py",
  "conftest.py",
  "main.py",
  "index.js",
  "index.ts",
  "webpack.config.js",
  "jest.config.js",
  "vitest.config.ts",
]);

export interface CompanionMetadataFiles {
  readmePath?: string;
  metadataJsonPath?: string;
}

export interface DiscoveredSolutionCandidate {
  filePath: string;
  fileName: string;
  directoryPath: string;
  blobSha: string;
  programmingLanguage: string;
  problemSlug: string | null;
  inferredTitle: string;
  companionFiles: CompanionMetadataFiles;
}

export interface ParsedReadmeOrMetadata {
  title: string | null;
  problemSlug: string | null;
  problemUrl: string | null;
  difficulty: DsaDifficulty | null;
  topics: string[];
  hasExplicitDifficultyEvidence: boolean;
  hasExplicitTopicEvidence: boolean;
}

export function detectLanguageFromFilePath(filePath: string): string | null {
  const fileName = filePath.split("/").pop() ?? "";
  const dotIdx = fileName.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === fileName.length - 1) {
    return null;
  }
  const ext = fileName.slice(dotIdx + 1).toLowerCase();
  return EXTENSION_LANGUAGE_MAP[ext] ?? null;
}

function isIgnoredPath(filePath: string): boolean {
  const parts = filePath.split("/");
  if (parts.some((seg) => IGNORED_DIRECTORIES.has(seg.toLowerCase()))) {
    return true;
  }
  const baseName = (parts[parts.length - 1] ?? "").toLowerCase();
  if (IGNORED_FILENAMES.has(baseName)) {
    return true;
  }
  return false;
}

const GENERIC_FILESTEMS = new Set([
  "solution",
  "solve",
  "ans",
  "answer",
  "code",
  "main",
  "program",
  "sol",
  "submission",
]);

const GENERIC_FOLDERS = new Set([
  "",
  ".",
  "solutions",
  "problems",
  "leetcode",
  "leetsync",
  "src",
  "easy",
  "medium",
  "hard",
  "arrays",
  "strings",
  "trees",
  "graphs",
  "dp",
  "dynamic-programming",
  "greedy",
  "recursion",
]);

export function normalizeProblemSlug(rawInput: string): string | null {
  let text = rawInput.trim();
  if (!text) return null;

  // Strip extension if present
  text = text.replace(/\.[a-z0-9]+$/i, "");
  // Strip leading problem index such as "0001-", "1.", "121_", "0053 "
  text = text.replace(/^\d+[\s._-]+/, "");
  // Split CamelCase / PascalCase into kebab tokens ("TwoSum" -> "Two Sum")
  text = text.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  text = text.toLowerCase();
  // Replace non-alphanumeric separators with hyphens
  text = text.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  if (!text || text.length < 2 || GENERIC_FILESTEMS.has(text)) {
    return null;
  }
  if (/^\d+$/.test(text)) {
    return null;
  }
  return text;
}

export function formatTitleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => {
      if (word === "ii" || word === "iii" || word === "iv") {
        return word.toUpperCase();
      }
      if (word === "bst" || word === "dfs" || word === "bfs" || word === "lru") {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function deriveSlugAndTitleFromPath(filePath: string): {
  slug: string | null;
  title: string;
} {
  const parts = filePath.split("/").filter(Boolean);
  const fileName = parts[parts.length - 1] ?? filePath;
  const stem = fileName.replace(/\.[a-z0-9]+$/i, "");

  // Prefer descriptive file stem unless it is generic ("solution.py", "Main.java", etc.)
  const fileSlug = normalizeProblemSlug(stem);
  if (fileSlug) {
    return { slug: fileSlug, title: formatTitleFromSlug(fileSlug) };
  }

  // Otherwise check nearest non-generic parent folder (e.g. `0001-two-sum/solution.py` or `Medium/53-maximum-subarray/solution.cpp`)
  for (let i = parts.length - 2; i >= 0; i -= 1) {
    const folder = parts[i];
    if (GENERIC_FOLDERS.has(folder.toLowerCase())) {
      continue;
    }
    const folderSlug = normalizeProblemSlug(folder);
    if (folderSlug) {
      return { slug: folderSlug, title: formatTitleFromSlug(folderSlug) };
    }
  }

  const fallbackTitle = stem.replace(/[-_]+/g, " ").trim() || "Untitled Problem";
  return { slug: null, title: fallbackTitle };
}

/**
 * Discovers candidate LeetCode solution files across nested directories inside
 * a GitHub repository tree and links sibling README / JSON metadata files.
 */
export function discoverSolutionCandidates(
  entries: GitHubTreeEntry[]
): DiscoveredSolutionCandidate[] {
  const blobEntries = entries.filter((e) => e.type === "blob");
  const filesByDir = new Map<string, Map<string, string>>();

  for (const entry of blobEntries) {
    const parts = entry.path.split("/");
    const fileName = (parts[parts.length - 1] ?? "").toLowerCase();
    const dirPath = parts.slice(0, -1).join("/");
    const dirMap = filesByDir.get(dirPath) ?? new Map<string, string>();
    dirMap.set(fileName, entry.path);
    filesByDir.set(dirPath, dirMap);
  }

  const candidates: DiscoveredSolutionCandidate[] = [];

  for (const entry of blobEntries) {
    if (isIgnoredPath(entry.path)) continue;
    const language = detectLanguageFromFilePath(entry.path);
    if (!language) continue;

    const parts = entry.path.split("/");
    const fileName = parts[parts.length - 1] ?? entry.path;
    const dirPath = parts.slice(0, -1).join("/");
    const dirMap = filesByDir.get(dirPath);

    const readmePath =
      dirMap?.get("readme.md") ??
      dirMap?.get("readme.markdown") ??
      dirMap?.get("notes.md");

    const metadataJsonPath =
      dirMap?.get("metadata.json") ??
      dirMap?.get("stats.json") ??
      dirMap?.get(".leetcode.json") ??
      dirMap?.get("problem.json");

    const { slug, title } = deriveSlugAndTitleFromPath(entry.path);

    candidates.push({
      filePath: entry.path,
      fileName,
      directoryPath: dirPath,
      blobSha: entry.sha,
      programmingLanguage: language,
      problemSlug: slug,
      inferredTitle: title,
      companionFiles: {
        readmePath,
        metadataJsonPath,
      },
    });
  }

  return candidates;
}

/**
 * Extracts verified or strongly evidenced LeetCode metadata from a README.md,
 * optional JSON metadata file, and/or code comments, WITHOUT fabricating values.
 */
export function parseReadmeAndMetadata(params: {
  readmeContent?: string | null;
  metadataJsonContent?: string | null;
  codeContent?: string | null;
}): ParsedReadmeOrMetadata {
  let title: string | null = null;
  let problemSlug: string | null = null;
  let problemUrl: string | null = null;
  let difficulty: DsaDifficulty | null = null;
  const topics = new Set<string>();

  // 1. Optional JSON companion file (e.g. metadata.json / stats.json)
  if (params.metadataJsonContent) {
    try {
      const parsed = JSON.parse(params.metadataJsonContent) as Record<
        string,
        unknown
      >;
      if (typeof parsed.title === "string" && parsed.title.trim()) {
        title = parsed.title.trim();
      }
      if (typeof parsed.slug === "string" && parsed.slug.trim()) {
        problemSlug = parsed.slug.trim().toLowerCase();
      } else if (
        typeof parsed.titleSlug === "string" &&
        parsed.titleSlug.trim()
      ) {
        problemSlug = parsed.titleSlug.trim().toLowerCase();
      }
      if (
        typeof parsed.url === "string" &&
        parsed.url.includes("leetcode.com/problems/")
      ) {
        problemUrl = parsed.url.trim();
      }
      if (typeof parsed.difficulty === "string") {
        const d = parsed.difficulty.trim().toLowerCase();
        if (d === "easy") difficulty = "Easy";
        else if (d === "medium") difficulty = "Medium";
        else if (d === "hard") difficulty = "Hard";
      }
      if (Array.isArray(parsed.topics)) {
        for (const t of parsed.topics) {
          if (typeof t === "string" && t.trim()) topics.add(t.trim());
        }
      } else if (typeof parsed.topic === "string" && parsed.topic.trim()) {
        topics.add(parsed.topic.trim());
      }
    } catch {
      // Malformed companion JSON is safely ignored
    }
  }

  // 2. README.md content (LeetSync / LeetHub / markdown notes)
  const readme = params.readmeContent ?? "";
  if (readme) {
    // LeetCode problem URL & canonical slug
    const urlMatch =
      /https?:\/\/(?:www\.)?leetcode\.com\/problems\/([a-z0-9-]+)\/?/i.exec(
        readme
      );
    if (urlMatch) {
      problemSlug = problemSlug ?? urlMatch[1].toLowerCase();
      problemUrl =
        problemUrl ??
        `https://leetcode.com/problems/${urlMatch[1].toLowerCase()}/`;
    }

    // Markdown or HTML heading title: `<h2><a href="...">1. Two Sum</a></h2>` or `# 1. Two Sum`
    const htmlHeading = /<h[1-3][^>]*>(?:<a[^>]*>)?\s*(?:\d+\.\s*)?([^<\n]+?)(?:<\/a>)?<\/h[1-3]>/i.exec(
      readme
    );
    const mdHeading = /^#{1,3}\s+(?:\[)?(?:\d+\.\s*)?([^\n\]]+)/m.exec(readme);
    const rawHeading = htmlHeading?.[1] ?? mdHeading?.[1];
    if (!title && rawHeading) {
      const cleaned = rawHeading.replace(/\[|\]/g, "").trim();
      if (cleaned && !/^(easy|medium|hard)$/i.test(cleaned)) {
        title = cleaned;
      }
    }

    // Explicit difficulty in LeetHub / LeetSync markup or shields badge
    if (!difficulty) {
      const explicitDiff =
        /(?:<h[2-4][^>]*>\s*(Easy|Medium|Hard)\s*<\/h[2-4]>|\*{0,2}Difficulty\*{0,2}\s*[:|-]\s*\*{0,2}(Easy|Medium|Hard)\*{0,2}|Difficulty-(Easy|Medium|Hard))/i.exec(
          readme
        );
      const matched = explicitDiff?.[1] ?? explicitDiff?.[2] ?? explicitDiff?.[3];
      if (matched) {
        const lower = matched.toLowerCase();
        if (lower === "easy") difficulty = "Easy";
        else if (lower === "medium") difficulty = "Medium";
        else if (lower === "hard") difficulty = "Hard";
      }
    }

    // Explicit topics/tags line if provided in README (strip HTML tags first)
    const plainReadme = readme.replace(/<[^>]+>/g, " ");
    const topicsLine =
      /(?:\*{0,2}(?:Topics?|Tags?)\*{0,2}\s*[:|-]\s*)([^\n]+)/i.exec(
        plainReadme
      );
    if (topicsLine?.[1]) {
      const rawTags = topicsLine[1]
        .replace(/[`*[\]]/g, "")
        .split(/[,|/]/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && t.length <= 40);
      for (const tag of rawTags) {
        topics.add(tag);
      }
    }
  }

  // 3. Solution source header comments (e.g. `@lc app=leetcode id=1 lang=python3` or leetcode URL in comments)
  const code = params.codeContent ?? "";
  if (code) {
    const headerSlice = code.slice(0, 1500);
    if (!problemUrl) {
      const codeUrl =
        /https?:\/\/(?:www\.)?leetcode\.com\/problems\/([a-z0-9-]+)\/?/i.exec(
          headerSlice
        );
      if (codeUrl) {
        problemSlug = problemSlug ?? codeUrl[1].toLowerCase();
        problemUrl = `https://leetcode.com/problems/${codeUrl[1].toLowerCase()}/`;
      }
    }
    const lcCommentSlug = /@lc[^\n]*\bid=(\d+)/i.exec(headerSlice);
    if (lcCommentSlug && !title) {
      const bracketTitle = /\[(\d+)\]\s+([^\n]+)/.exec(headerSlice);
      if (bracketTitle?.[2]) {
        title = bracketTitle[2].trim();
      }
    }
  }

  return {
    title,
    problemSlug,
    problemUrl,
    difficulty,
    topics: Array.from(topics),
    hasExplicitDifficultyEvidence: difficulty !== null,
    hasExplicitTopicEvidence: topics.size > 0,
  };
}
