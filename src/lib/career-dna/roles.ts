import type { CareerRoleDefinition } from "./types";

export const CAREER_ROLE_CATALOGUE: CareerRoleDefinition[] = [
  {
    id: "sde",
    name: "Software Development Engineer",
    shortTitle: "SDE",
    description:
      "Designs scalable algorithms, backend services, and production software systems with strong computer science fundamentals.",
    requiredSkills: [
      {
        label: "TypeScript / JavaScript",
        aliases: ["typescript", "javascript", "ts", "js"],
      },
      {
        label: "Python or Java / C++",
        aliases: ["python", "java", "c++", "cpp", "go", "golang"],
      },
      {
        label: "SQL & Relational Databases",
        aliases: ["postgresql", "postgres", "sql", "mysql", "sqlite"],
      },
      {
        label: "Git & System Building",
        aliases: ["git", "github", "docker", "rest", "api", "next.js", "node.js"],
      },
    ],
    preferredSkills: [
      { label: "System Design", aliases: ["system design", "distributed systems", "redis", "caching"] },
      { label: "React / Web UI", aliases: ["react", "next.js", "nextjs"] },
      { label: "Cloud & Containers", aliases: ["aws", "gcp", "azure", "docker", "kubernetes"] },
    ],
    dsaFocusTopics: ["Arrays", "Trees", "Graphs", "Dynamic Programming", "Binary Search"],
    expectations: {
      minDsaSolved: 25,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 70,
      minInterviewScore: 75,
    },
    weights: {
      technicalSkills: 0.25,
      problemSolving: 0.35,
      projects: 0.15,
      aptitude: 0.1,
      interviewReadiness: 0.15,
    },
  },
  {
    id: "fullstack",
    name: "Full-Stack Developer",
    shortTitle: "Full-Stack",
    description:
      "Builds end-to-end web products spanning responsive user interfaces, API layers, authentication, and relational data models.",
    requiredSkills: [
      {
        label: "TypeScript / JavaScript",
        aliases: ["typescript", "javascript", "ts", "js"],
      },
      {
        label: "React / Next.js",
        aliases: ["react", "next.js", "nextjs"],
      },
      {
        label: "PostgreSQL / SQL",
        aliases: ["postgresql", "postgres", "sql", "mysql", "supabase"],
      },
      {
        label: "Tailwind / CSS UI",
        aliases: ["tailwind", "tailwindcss", "tailwind css", "css", "html"],
      },
    ],
    preferredSkills: [
      { label: "Node.js / Backend APIs", aliases: ["node.js", "nodejs", "express", "fastapi", "rest"] },
      { label: "Validation & Testing", aliases: ["zod", "jest", "vitest", "playwright"] },
      { label: "Cloud Deployment", aliases: ["vercel", "docker", "aws"] },
    ],
    dsaFocusTopics: ["Arrays", "Strings", "Trees", "Graphs", "Stacks"],
    expectations: {
      minDsaSolved: 15,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 65,
      minInterviewScore: 70,
    },
    weights: {
      technicalSkills: 0.35,
      problemSolving: 0.18,
      projects: 0.27,
      aptitude: 0.08,
      interviewReadiness: 0.12,
    },
  },
  {
    id: "backend",
    name: "Backend Developer",
    shortTitle: "Backend",
    description:
      "Architects reliable APIs, database schemas, authentication flows, and performance-tuned server workloads.",
    requiredSkills: [
      {
        label: "Backend Language (Node / Python / Java / Go)",
        aliases: ["node.js", "nodejs", "typescript", "python", "java", "go", "golang"],
      },
      {
        label: "PostgreSQL & SQL Optimization",
        aliases: ["postgresql", "postgres", "sql", "mysql"],
      },
      {
        label: "API Design & Auth",
        aliases: ["rest", "graphql", "supabase", "express", "fastapi", "next.js"],
      },
    ],
    preferredSkills: [
      { label: "Caching & Queues", aliases: ["redis", "kafka", "rabbitmq"] },
      { label: "Docker & Linux", aliases: ["docker", "linux", "kubernetes"] },
      { label: "System Design", aliases: ["system design", "distributed systems"] },
    ],
    dsaFocusTopics: ["Arrays", "Graphs", "Trees", "Dynamic Programming", "Heap / Priority Queue"],
    expectations: {
      minDsaSolved: 20,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 65,
      minInterviewScore: 72,
    },
    weights: {
      technicalSkills: 0.32,
      problemSolving: 0.28,
      projects: 0.2,
      aptitude: 0.08,
      interviewReadiness: 0.12,
    },
  },
  {
    id: "frontend",
    name: "Frontend Developer",
    shortTitle: "Frontend",
    description:
      "Crafts accessible, responsive, high-performance web interfaces with modern component architectures and state management.",
    requiredSkills: [
      {
        label: "TypeScript / JavaScript",
        aliases: ["typescript", "javascript", "ts", "js"],
      },
      {
        label: "React / Next.js",
        aliases: ["react", "next.js", "nextjs", "vue", "angular"],
      },
      {
        label: "CSS / Tailwind CSS",
        aliases: ["tailwind", "tailwindcss", "tailwind css", "css", "html"],
      },
    ],
    preferredSkills: [
      { label: "Data Visualization", aliases: ["recharts", "d3", "chart.js"] },
      { label: "Forms & Validation", aliases: ["zod", "react hook form"] },
      { label: "Testing & Accessibility", aliases: ["playwright", "vitest", "jest"] },
    ],
    dsaFocusTopics: ["Arrays", "Strings", "Trees", "Recursion", "Sliding Window"],
    expectations: {
      minDsaSolved: 12,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 65,
      minInterviewScore: 70,
    },
    weights: {
      technicalSkills: 0.38,
      problemSolving: 0.15,
      projects: 0.27,
      aptitude: 0.08,
      interviewReadiness: 0.12,
    },
  },
  {
    id: "data-analyst",
    name: "Data Analyst",
    shortTitle: "Data Analyst",
    description:
      "Translates structured datasets into executive insights using SQL querying, quantitative reasoning, and visual reporting.",
    requiredSkills: [
      {
        label: "SQL & Relational Querying",
        aliases: ["sql", "postgresql", "postgres", "mysql", "bigquery"],
      },
      {
        label: "Python or R",
        aliases: ["python", "pandas", "numpy", "r"],
      },
      {
        label: "BI & Data Visualization",
        aliases: ["recharts", "tableau", "power bi", "matplotlib", "excel"],
      },
    ],
    preferredSkills: [
      { label: "Statistics & Probability", aliases: ["statistics", "probability"] },
      { label: "ETL / Data Modeling", aliases: ["dbt", "etl", "spark"] },
    ],
    dsaFocusTopics: ["Arrays", "Strings", "Binary Search"],
    expectations: {
      minDsaSolved: 8,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 75,
      minInterviewScore: 70,
    },
    weights: {
      technicalSkills: 0.3,
      problemSolving: 0.12,
      projects: 0.2,
      aptitude: 0.25,
      interviewReadiness: 0.13,
    },
  },
  {
    id: "data-scientist",
    name: "Data Scientist",
    shortTitle: "Data Scientist",
    description:
      "Builds predictive models, statistical experiments, and analytical pipelines grounded in strong quantitative rigor.",
    requiredSkills: [
      {
        label: "Python Data Stack",
        aliases: ["python", "pandas", "numpy", "scikit-learn", "scipy"],
      },
      {
        label: "SQL & Databases",
        aliases: ["sql", "postgresql", "postgres", "mysql"],
      },
      {
        label: "Machine Learning / Statistics",
        aliases: ["machine learning", "ml", "statistics", "scikit-learn", "pytorch", "tensorflow"],
      },
    ],
    preferredSkills: [
      { label: "Data Visualization", aliases: ["matplotlib", "seaborn", "recharts", "plotly"] },
      { label: "Deep Learning / NLP", aliases: ["pytorch", "tensorflow", "nlp"] },
    ],
    dsaFocusTopics: ["Arrays", "Dynamic Programming", "Graphs", "Binary Search"],
    expectations: {
      minDsaSolved: 12,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 78,
      minInterviewScore: 72,
    },
    weights: {
      technicalSkills: 0.32,
      problemSolving: 0.16,
      projects: 0.22,
      aptitude: 0.18,
      interviewReadiness: 0.12,
    },
  },
  {
    id: "ml-engineer",
    name: "Machine Learning Engineer",
    shortTitle: "ML Engineer",
    description:
      "Productionizes machine learning and LLM pipelines with reliable APIs, model evaluation, and strong algorithmic foundations.",
    requiredSkills: [
      {
        label: "Python",
        aliases: ["python"],
      },
      {
        label: "ML Frameworks (PyTorch / TensorFlow / Scikit-learn)",
        aliases: ["pytorch", "tensorflow", "scikit-learn", "machine learning", "ml", "llm"],
      },
      {
        label: "Data & API Engineering (SQL / FastAPI / Docker)",
        aliases: ["sql", "postgresql", "fastapi", "docker", "rest"],
      },
    ],
    preferredSkills: [
      { label: "MLOps & Deployment", aliases: ["docker", "kubernetes", "aws", "mlflow"] },
      { label: "TypeScript / Web Integration", aliases: ["typescript", "next.js"] },
    ],
    dsaFocusTopics: ["Arrays", "Dynamic Programming", "Graphs", "Trees"],
    expectations: {
      minDsaSolved: 18,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 72,
      minInterviewScore: 72,
    },
    weights: {
      technicalSkills: 0.34,
      problemSolving: 0.24,
      projects: 0.22,
      aptitude: 0.08,
      interviewReadiness: 0.12,
    },
  },
  {
    id: "qa-automation",
    name: "QA / Automation Engineer",
    shortTitle: "QA Automation",
    description:
      "Ensures software reliability through automated end-to-end test suites, API contract verification, and systematic debugging.",
    requiredSkills: [
      {
        label: "Programming / Scripting (JS / TS / Python / Java)",
        aliases: ["typescript", "javascript", "python", "java"],
      },
      {
        label: "Test Automation (Playwright / Cypress / Selenium / Jest)",
        aliases: ["playwright", "cypress", "selenium", "jest", "vitest", "pytest"],
      },
      {
        label: "SQL & API Testing",
        aliases: ["sql", "postgresql", "postman", "rest", "api"],
      },
    ],
    preferredSkills: [
      { label: "CI/CD Pipelines", aliases: ["github actions", "jenkins", "docker"] },
      { label: "Web Frameworks", aliases: ["react", "next.js"] },
    ],
    dsaFocusTopics: ["Arrays", "Strings", "Linked Lists", "Stacks"],
    expectations: {
      minDsaSolved: 10,
      minProjectsCompleted: 1,
      minAptitudeAccuracy: 70,
      minInterviewScore: 68,
    },
    weights: {
      technicalSkills: 0.34,
      problemSolving: 0.18,
      projects: 0.2,
      aptitude: 0.15,
      interviewReadiness: 0.13,
    },
  },
  {
    id: "cloud-devops",
    name: "Cloud / DevOps Engineer",
    shortTitle: "Cloud / DevOps",
    description:
      "Automates cloud infrastructure, container orchestration, observability, and zero-downtime deployment pipelines.",
    requiredSkills: [
      {
        label: "Linux & Scripting (Bash / Python / Go)",
        aliases: ["linux", "bash", "python", "go", "golang"],
      },
      {
        label: "Containers (Docker / Kubernetes)",
        aliases: ["docker", "kubernetes", "k8s"],
      },
      {
        label: "Cloud Platform (AWS / GCP / Azure)",
        aliases: ["aws", "gcp", "azure", "terraform", "vercel", "cloudflare"],
      },
    ],
    preferredSkills: [
      { label: "CI/CD & GitOps", aliases: ["github actions", "jenkins", "ci/cd"] },
      { label: "Databases & Monitoring", aliases: ["postgresql", "prometheus", "grafana"] },
    ],
    dsaFocusTopics: ["Arrays", "Graphs", "Trees"],
    expectations: {
      minDsaSolved: 10,
      minProjectsCompleted: 2,
      minAptitudeAccuracy: 65,
      minInterviewScore: 70,
    },
    weights: {
      technicalSkills: 0.4,
      problemSolving: 0.14,
      projects: 0.26,
      aptitude: 0.08,
      interviewReadiness: 0.12,
    },
  },
  {
    id: "cybersecurity",
    name: "Cybersecurity Analyst",
    shortTitle: "Cybersecurity",
    description:
      "Protects applications, networks, and data stores through threat modeling, vulnerability analysis, and access control auditing.",
    requiredSkills: [
      {
        label: "Networking & Linux",
        aliases: ["linux", "networking", "tcp/ip", "wireshark"],
      },
      {
        label: "Security & Auth Controls",
        aliases: ["cybersecurity", "owasp", "oauth", "jwt", "rls", "auth", "encryption"],
      },
      {
        label: "Scripting (Python / Bash)",
        aliases: ["python", "bash", "powershell"],
      },
    ],
    preferredSkills: [
      { label: "SQL & Web App Security", aliases: ["sql", "postgresql", "burp suite"] },
      { label: "Cloud Security", aliases: ["aws", "docker", "iam"] },
    ],
    dsaFocusTopics: ["Arrays", "Strings", "Graphs"],
    expectations: {
      minDsaSolved: 10,
      minProjectsCompleted: 1,
      minAptitudeAccuracy: 72,
      minInterviewScore: 70,
    },
    weights: {
      technicalSkills: 0.38,
      problemSolving: 0.14,
      projects: 0.2,
      aptitude: 0.15,
      interviewReadiness: 0.13,
    },
  },
];
