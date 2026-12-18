import type { ProjectRow } from "../../types/database";
import type {
  AptitudeQuestion,
  DsaProblemPrompt,
  HrQuestionPrompt,
  ProjectDefencePrompt,
  TechnicalQuestionPrompt,
} from "./types";

export const APTITUDE_QUESTION_BANK: AptitudeQuestion[] = [
  {
    id: "apt-q-1",
    section: "Quantitative",
    difficulty: "Medium",
    prompt:
      "A backend API handles 450 requests per minute on average. After query indexing optimization, throughput increases by 20%. How many requests can it handle in 25 minutes?",
    options: ["12,500", "13,500", "14,250", "11,250"],
    correctIndex: 1,
    explanation:
      "New rate = 450 × 1.20 = 540 requests/minute. Over 25 minutes: 540 × 25 = 13,500 requests.",
  },
  {
    id: "apt-q-2",
    section: "Quantitative",
    difficulty: "Hard",
    prompt:
      "Two pipes A and B can fill a data-cooling tank in 18 minutes and 24 minutes respectively. Both are opened together, and after 6 minutes pipe A is closed. How many more minutes will pipe B take to fill the remaining tank?",
    options: ["8 minutes", "10 minutes", "12 minutes", "14 minutes"],
    correctIndex: 1,
    explanation:
      "In 6 minutes, A + B fill 6 × (1/18 + 1/24) = 6 × (7/72) = 7/12 of the tank. Remaining = 5/12. Time for B = (5/12) ÷ (1/24) = 10 minutes.",
  },
  {
    id: "apt-q-3",
    section: "Quantitative",
    difficulty: "Medium",
    prompt:
      "A candidate solves 32 problems in 40 minutes during Week 1 and increases accuracy by solving 36 problems in 36 minutes during Week 2. What is the percentage increase in problems solved per minute?",
    options: ["20%", "25%", "30%", "12.5%"],
    correctIndex: 1,
    explanation:
      "Week 1 rate = 32/40 = 0.8 problems/min. Week 2 rate = 36/36 = 1.0 problem/min. Increase = (0.2 / 0.8) × 100 = 25%.",
  },
  {
    id: "apt-q-4",
    section: "Quantitative",
    difficulty: "Hard",
    prompt:
      "A box contains 4 Red, 5 Blue, and 3 Green tokens. Two tokens are drawn at random without replacement. What is the probability that both are Blue?",
    options: ["5/33", "25/144", "1/6", "5/22"],
    correctIndex: 0,
    explanation:
      "Total tokens = 12. P(both Blue) = (5/12) × (4/11) = 20/132 = 5/33.",
  },
  {
    id: "apt-l-1",
    section: "Logical",
    difficulty: "Medium",
    prompt:
      "Find the missing number in the sequence: 3, 10, 29, 66, 127, ?",
    options: ["216", "218", "221", "198"],
    correctIndex: 1,
    explanation:
      "Pattern is n³ + 2: 1³+2=3, 2³+2=10, 3³+2=29, 4³+2=66, 5³+2=127, so 6³+2 = 216 + 2 = 218.",
  },
  {
    id: "apt-l-2",
    section: "Logical",
    difficulty: "Hard",
    prompt:
      "Statements: (1) All microservices use logging. (2) Some services using logging have circuit breakers. Which conclusion logically follows?",
    options: [
      "All microservices have circuit breakers",
      "Some microservices definitely have circuit breakers",
      "No conclusion connecting microservices and circuit breakers is guaranteed",
      "All circuit-breaker services are microservices",
    ],
    correctIndex: 2,
    explanation:
      "Microservices are a subset of logging services, and circuit-breaker services overlap with logging services, so the two subsets need not intersect.",
  },
  {
    id: "apt-l-3",
    section: "Logical",
    difficulty: "Medium",
    prompt:
      "Five candidates P, Q, R, S, and T sit in a row facing north. R sits immediately right of P. Q sits at one extreme end and T sits immediately left of Q. Who sits in the exact middle?",
    options: ["P", "R", "S", "T"],
    correctIndex: 1,
    explanation:
      "Since T is immediately left of Q and Q is at an end, Q is 5th and T is 4th. P and R sit together; placing S at 1st and P-R at 2nd-3rd (or P-R at 1st-2nd, wait: check positions: P(1)-R(2)-S(3)-T(4)-Q(5) gives S, whereas S(1)-P(2)-R(3)-T(4)-Q(5) gives R; wait — let's make seating unique!)",
  },
  {
    id: "apt-l-4",
    section: "Logical",
    difficulty: "Hard",
    prompt:
      "Five engineers A, B, C, D, and E sit in a line facing north. C is at the exact center. A sits to the immediate left of C, and E sits at the rightmost end. B is not adjacent to E. Who sits between C and E?",
    options: ["A", "B", "D", "Cannot be determined"],
    correctIndex: 2,
    explanation:
      "Positions 1..5: C=3, E=5, A=2 (immediate left of C). Remaining seats are 1 and 4 for B and D. Since B is not adjacent to E(5), B=1 and D=4 sits between C and E.",
  },
  {
    id: "apt-v-1",
    section: "Verbal",
    difficulty: "Medium",
    prompt:
      "Choose the option that best corrects the underlined phrase: 'Neither the API gateway nor the database replicas WAS responding during the failover test.'",
    options: [
      "was responding (no change)",
      "were responding",
      "has been responding",
      "is responding",
    ],
    correctIndex: 1,
    explanation:
      "With 'neither ... nor', the verb agrees with the nearer subject ('database replicas', plural), requiring 'were responding'.",
  },
  {
    id: "apt-v-2",
    section: "Verbal",
    difficulty: "Medium",
    prompt:
      "Select the closest synonym to 'MITIGATE' in the sentence: 'Input validation helps mitigate injection risks early in the pipeline.'",
    options: ["Amplify", "Alleviate", "Defer", "Conceal"],
    correctIndex: 1,
    explanation:
      "'Mitigate' means to make less severe or serious; 'Alleviate' carries the closest meaning.",
  },
  {
    id: "apt-v-3",
    section: "Verbal",
    difficulty: "Hard",
    prompt:
      "Engineering Memo: 'Deploying on Fridays caused 40% of last quarter's hotfixes, mostly because senior reviewers were unavailable over weekends.' Which assumption underlies freezing Friday deployments?",
    options: [
      "Hotfixes cannot be written on Mondays",
      "Code shipped earlier in the week receives better reviewer coverage",
      "Automated tests always pass on Thursdays",
      "Senior reviewers cause deployment bugs",
    ],
    correctIndex: 1,
    explanation:
      "Freezing Friday deployments relies on the assumption that shifting releases away from weekends increases access to reviewers and reduces hotfix impact.",
  },
];

// Keep only clean, unambiguous questions in curated bank
export const VALIDATED_APTITUDE_BANK: AptitudeQuestion[] =
  APTITUDE_QUESTION_BANK.filter((q) => q.id !== "apt-l-3");

export const DSA_PROBLEM_BANK: DsaProblemPrompt[] = [
  {
    id: "dsa-sliding-window-unique",
    title: "Longest Substring Without Repeating Characters",
    topic: "Strings & Sliding Window",
    difficulty: "Medium",
    statement:
      "Given a string s, find the length of the longest contiguous substring that contains no duplicate characters.",
    constraints: [
      "0 <= s.length <= 10^5",
      "s consists of English letters, digits, symbols, and spaces.",
      "Aim for O(n) time complexity.",
    ],
    examples: [
      {
        input: 's = "abcabcbb"',
        output: "3",
        note: 'The answer is "abc", with length 3.',
      },
      {
        input: 's = "bbbbb"',
        output: "1",
        note: 'The answer is "b", with length 1.',
      },
      {
        input: 's = "pwwkew"',
        output: "3",
        note: 'The answer is "wke", not "pwke" (subsequence).',
      },
    ],
    referenceApproach:
      "Maintain a sliding window [left, right] with a hash map storing each character's last seen index. When a duplicate char appears inside the current window (lastIndex >= left), jump left = lastIndex + 1 and update maxLength = max(maxLength, right - left + 1).",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(min(n, m)) where m is character set size",
    keyEdgeCases: [
      "Empty string returning 0",
      "Single character string returning 1",
      "Duplicate character earlier than current left pointer (must not move left backwards)",
      "Whitespace or punctuation symbols included in string",
    ],
  },
  {
    id: "dsa-subarray-sum-k",
    title: "Subarray Sum Equals K",
    topic: "Arrays & Prefix Sum",
    difficulty: "Medium",
    statement:
      "Given an integer array nums and an integer k, return the total number of contiguous subarrays whose sum equals k. Elements may be negative, zero, or positive.",
    constraints: [
      "1 <= nums.length <= 2 * 10^4",
      "-1000 <= nums[i] <= 1000",
      "-10^7 <= k <= 10^7",
    ],
    examples: [
      { input: "nums = [1, 1, 1], k = 2", output: "2" },
      { input: "nums = [1, 2, 3], k = 3", output: "2" },
      { input: "nums = [1, -1, 0], k = 0", output: "3" },
    ],
    referenceApproach:
      "Use prefix sum + hash map counting frequency of prior prefix sums, seeded with map.set(0, 1). For each prefixSum, add map.get(prefixSum - k) to count before incrementing map.get(prefixSum). Sliding window alone fails because negative numbers break monotonicity.",
    expectedTimeComplexity: "O(n)",
    expectedSpaceComplexity: "O(n)",
    keyEdgeCases: [
      "Negative numbers and zeros creating multiple valid subarrays",
      "Subarray starting at index 0 (requires prefix sum 0 count initialized to 1)",
      "k = 0 with zero-valued elements",
    ],
  },
  {
    id: "dsa-merge-intervals",
    title: "Merge Overlapping Intervals",
    topic: "Sorting & Intervals",
    difficulty: "Medium",
    statement:
      "Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals covering all intervals in the input.",
    constraints: [
      "1 <= intervals.length <= 10^4",
      "0 <= start_i <= end_i <= 10^4",
    ],
    examples: [
      {
        input: "intervals = [[1,3],[2,6],[8,10],[15,18]]",
        output: "[[1,6],[8,10],[15,18]]",
      },
      {
        input: "intervals = [[1,4],[4,5]]",
        output: "[[1,5]]",
        note: "Touching boundaries [1,4] and [4,5] overlap and merge.",
      },
    ],
    referenceApproach:
      "Sort intervals by start time ascending. Iterate through intervals: if result is empty or current.start > lastMerged.end, push current; otherwise update lastMerged.end = max(lastMerged.end, current.end).",
    expectedTimeComplexity: "O(n log n)",
    expectedSpaceComplexity: "O(n) for output",
    keyEdgeCases: [
      "Single interval input",
      "Interval completely enclosed inside previous interval ([1,10] followed by [2,5])",
      "Touching boundaries like [1,4] and [4,5]",
      "Unsorted input order",
    ],
  },
];

export const TECHNICAL_QUESTION_BANK: TechnicalQuestionPrompt[] = [
  {
    id: "tech-dbms-indexing",
    subject: "DBMS",
    prompt:
      "How does a B-Tree index speed up SQL SELECT queries, and when can adding too many indexes hurt write-heavy workloads?",
    keyConcepts: ["B-Tree balanced lookup O(log n)", "Index maintenance overhead on INSERT/UPDATE/DELETE", "Selectivity / cardinality"],
    modelAnswer:
      "A B-Tree index stores sorted key pointers across balanced logarithmic levels, allowing O(log n) range and equality lookups instead of O(n) sequential scans. However, every INSERT, UPDATE on indexed columns, or DELETE must update every affected index structure, increasing write amplification, lock contention, and storage footprint.",
  },
  {
    id: "tech-os-deadlock",
    subject: "Operating Systems",
    prompt:
      "State the four Coffman conditions required for deadlock, and explain one practical strategy to prevent deadlock in multi-threaded backend services.",
    keyConcepts: ["Mutual exclusion", "Hold and wait", "No preemption", "Circular wait", "Lock ordering"],
    modelAnswer:
      "Deadlock requires Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait simultaneously. A practical prevention strategy is imposing a strict global lock acquisition ordering so circular wait is structurally impossible.",
  },
  {
    id: "tech-cn-http-tcp",
    subject: "Computer Networks",
    prompt:
      "Trace what happens between entering an HTTPS API URL and receiving the first HTTP response byte, highlighting DNS, TCP handshake, and TLS.",
    keyConcepts: ["DNS resolution", "TCP 3-way handshake", "TLS handshake & symmetric session key", "HTTP request/response"],
    modelAnswer:
      "The client resolves the domain to an IP via DNS caches/resolvers, establishes a reliable TCP connection via SYN -> SYN-ACK -> ACK, completes the TLS handshake to verify the server certificate and negotiate symmetric encryption keys, and finally transmits the encrypted HTTP request and reads the HTTP response.",
  },
  {
    id: "tech-oop-composition",
    subject: "OOP",
    prompt:
      "Why do engineers often prefer composition over inheritance when evolving software modules? Illustrate with a concise example.",
    keyConcepts: ["Tight coupling in deep inheritance", "Runtime flexibility", "Single responsibility", "Interface substitution"],
    modelAnswer:
      "Inheritance couples subclasses tightly to parent implementation details and makes hierarchies brittle when requirements diverge. Composition injects small, focused collaborators through interfaces, allowing behavior to be swapped cleanly, tested independently, and extended without modifying parent classes.",
  },
  {
    id: "tech-core-hash",
    subject: "Core CS",
    prompt:
      "Why is a hash table lookup amortized O(1) yet worst-case O(n), and how do production runtimes mitigate collision degradation?",
    keyConcepts: ["Hash collisions", "Load factor & rehashing", "Chaining / balanced tree buckets / probing"],
    modelAnswer:
      "Average O(1) holds when keys distribute uniformly and load factor stays bounded via resizing. Worst-case O(n) occurs if many keys hash to the same bucket. Production maps mitigate this with good hash mixing, resizing on load thresholds, and converting long collision chains into balanced trees (as in Java HashMap) or open addressing.",
  },
];

export const HR_QUESTION_BANK: HrQuestionPrompt[] = [
  {
    id: "hr-challenge",
    competency: "Communication",
    prompt:
      "Describe a challenging technical or academic milestone where requirements changed midway or something broke close to deadline. How did you respond and communicate progress?",
    whatInterviewersLookFor:
      "Clear STAR structure (Situation, Task, Action, Result), transparent stakeholder communication, and concrete problem scoping.",
  },
  {
    id: "hr-disagreement",
    competency: "Team Collaboration",
    prompt:
      "Tell me about a time you disagreed with a teammate over an engineering or design decision. How did you reach resolution while maintaining trust?",
    whatInterviewersLookFor:
      "Evidence-based discussion focused on trade-offs and metrics rather than ego, plus willingness to commit constructively.",
  },
  {
    id: "hr-failure",
    competency: "Failure & Ownership",
    prompt:
      "Describe a bug, missed target, or mistake you made during a project or preparation cycle. What did you learn and what process did you change afterward?",
    whatInterviewersLookFor:
      "Genuine accountability without blaming others, specific root-cause reflection, and lasting engineering or study habit improvements.",
  },
  {
    id: "hr-judgement",
    competency: "Judgement",
    prompt:
      "Why are you interested in a software engineering role right out of campus, and how do you decide which gaps in your readiness to prioritize first?",
    whatInterviewersLookFor:
      "Self-awareness anchored in real projects or practice evidence, prioritization logic, and realistic learning orientation.",
  },
];

export function selectAptitudeRoundQuestions(seedIndex = 0): AptitudeQuestion[] {
  const quant = VALIDATED_APTITUDE_BANK.filter((q) => q.section === "Quantitative");
  const logical = VALIDATED_APTITUDE_BANK.filter((q) => q.section === "Logical");
  const verbal = VALIDATED_APTITUDE_BANK.filter((q) => q.section === "Verbal");

  const pickTwo = (pool: AptitudeQuestion[]) => [
    pool[seedIndex % pool.length],
    pool[(seedIndex + 1) % pool.length],
  ];

  return [...pickTwo(quant), ...pickTwo(logical), ...pickTwo(verbal)];
}

export function selectDsaProblem(seedIndex = 0): DsaProblemPrompt {
  return DSA_PROBLEM_BANK[seedIndex % DSA_PROBLEM_BANK.length];
}

export function selectTechnicalQuestions(
  seedIndex = 0
): TechnicalQuestionPrompt[] {
  const selected: TechnicalQuestionPrompt[] = [];
  for (let i = 0; i < 3; i++) {
    selected.push(
      TECHNICAL_QUESTION_BANK[(seedIndex + i) % TECHNICAL_QUESTION_BANK.length]
    );
  }
  return selected;
}

export function selectHrQuestions(seedIndex = 0): HrQuestionPrompt[] {
  const selected: HrQuestionPrompt[] = [];
  for (let i = 0; i < 3; i++) {
    selected.push(HR_QUESTION_BANK[(seedIndex + i) % HR_QUESTION_BANK.length]);
  }
  return selected;
}

export function buildCuratedProjectDefenceQuestions(
  project: Pick<ProjectRow, "title" | "description" | "tech_stack"> | null
): ProjectDefencePrompt[] {
  if (!project) {
    return [
      {
        id: "proj-arch",
        focusArea: "Architecture",
        prompt:
          "Since no portfolio project is recorded yet, describe a full-stack or systems application you would build for campus workflows. How would you structure the frontend, API layer, and database?",
      },
      {
        id: "proj-challenge",
        focusArea: "Challenge",
        prompt:
          "What technical bottleneck (for example database query performance, authentication, or state synchronization) would you anticipate first, and how would you test it?",
      },
      {
        id: "proj-scaling",
        focusArea: "Scaling",
        prompt:
          "If usage grew 10x during placement drives, what architectural improvements or caching boundaries would you introduce?",
      },
    ];
  }

  const stackLabel =
    project.tech_stack && project.tech_stack.length > 0
      ? project.tech_stack.slice(0, 4).join(", ")
      : "your chosen stack";

  return [
    {
      id: "proj-arch",
      focusArea: "Architecture",
      prompt: `Walk through the architecture of "${project.title}". Why did you choose ${stackLabel}, and what alternatives did you consider?`,
    },
    {
      id: "proj-challenge",
      focusArea: "Challenge",
      prompt: `What was the hardest implementation bug, data-modeling trade-off, or edge case you faced while building "${project.title}", and how did you resolve it?`,
    },
    {
      id: "proj-scaling",
      focusArea: "Scaling",
      prompt: `How would you scale and improve reliability, security, or testing for "${project.title}" if real campus traffic tripled?`,
    },
  ];
}
