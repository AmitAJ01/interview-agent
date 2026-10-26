import { RoleProfile, SeniorityLevel } from "@/types/role-profile";
import { isGeminiConfigured } from "@/lib/env";
import { roleProfileSchema } from "@/lib/validation";

interface SkillMapping {
  name: string;
  pattern: RegExp;
  interviewTopic: string;
}

const SKILL_CATALOG: SkillMapping[] = [
  { name: "TypeScript", pattern: /\b(typescript|ts)\b/i, interviewTopic: "TypeScript Type System, Generics, and Inference" },
  { name: "JavaScript", pattern: /\b(javascript|es6|esnext)\b/i, interviewTopic: "JavaScript Event Loop, Closures, and Async Execution" },
  { name: "React", pattern: /\b(react|react\.js|reactjs)\b/i, interviewTopic: "React Reconciliation, State Management, and Performance" },
  { name: "Next.js", pattern: /\b(next\.js|nextjs)\b/i, interviewTopic: "Server Components, Hydration, and Edge Routing" },
  { name: "Node.js", pattern: /\b(node|node\.js|nodejs)\b/i, interviewTopic: "Node.js Streams, Concurrency, and Backend Architecture" },
  { name: "Go", pattern: /\b(go|golang)\b/i, interviewTopic: "Go Goroutines, Channels, and Memory Management" },
  { name: "Python", pattern: /\b(python|python3)\b/i, interviewTopic: "Python Generators, Memory Model, and AsyncIO" },
  { name: "Java", pattern: /\b(java|jvm)\b/i, interviewTopic: "JVM Garbage Collection, Multithreading, and OOP Patterns" },
  { name: "C++", pattern: /\b(c\+\+)\b/i, interviewTopic: "C++ Memory Safety, RAII, and Pointers" },
  { name: "Rust", pattern: /\b(rust)\b/i, interviewTopic: "Rust Ownership, Lifetimes, and Concurrency" },
  { name: "PostgreSQL", pattern: /\b(postgresql|postgres)\b/i, interviewTopic: "PostgreSQL Indexing (B-Tree/GIN), Query Planning, and Transactions" },
  { name: "SQL", pattern: /\b(sql|relational database)\b/i, interviewTopic: "SQL Joins, Window Functions, and Index Optimization" },
  { name: "Redis", pattern: /\b(redis)\b/i, interviewTopic: "In-Memory Caching Strategies, Data Structures, and Eviction" },
  { name: "Kafka", pattern: /\b(kafka|event streaming)\b/i, interviewTopic: "Distributed Messaging, Partitioning, and Consumer Groups" },
  { name: "Docker", pattern: /\b(docker|containers)\b/i, interviewTopic: "Containerization, Multi-stage Builds, and Layer Optimization" },
  { name: "Kubernetes", pattern: /\b(kubernetes|k8s)\b/i, interviewTopic: "Container Orchestration, Pod Scheduling, and Resilience" },
  { name: "AWS", pattern: /\b(aws|amazon web services)\b/i, interviewTopic: "Cloud Architecture, Serverless, and IAM Security" },
  { name: "GCP", pattern: /\b(gcp|google cloud)\b/i, interviewTopic: "Google Cloud Infrastructure and BigQuery Data Pipelines" },
  { name: "System Design", pattern: /\b(system design|distributed systems|scalability|high throughput)\b/i, interviewTopic: "Distributed System Design, CAP Theorem, and Partitioning" },
  { name: "Microservices", pattern: /\b(microservices|service-oriented)\b/i, interviewTopic: "Service Boundaries, Idempotency, and RPC Communication" },
  { name: "GraphQL", pattern: /\b(graphql)\b/i, interviewTopic: "GraphQL Schema Design, Resolvers, and N+1 Optimization" },
  { name: "REST APIs", pattern: /\b(rest|restful|api design)\b/i, interviewTopic: "RESTful API Standards, Idempotency, and HTTP Status Codes" },
  { name: "Data Structures & Algorithms", pattern: /\b(dsa|algorithms|data structures)\b/i, interviewTopic: "Algorithmic Complexity, Trees, Graphs, and Dynamic Programming" },
  { name: "CI/CD", pattern: /\b(ci\/cd|continuous integration|github actions)\b/i, interviewTopic: "Automated Testing, Continuous Delivery, and Build Pipelines" },
  { name: "Tailwind CSS", pattern: /\b(tailwind|tailwindcss)\b/i, interviewTopic: "Modern CSS Architecture and Responsive UI Systems" },
];

/**
 * Extracts a structured RoleProfile locally without requiring an AI model or API key.
 * Fast, deterministic, and free.
 */
export function extractRoleProfileLocal(
  title: string,
  rawText: string,
  fallbackSeniority: SeniorityLevel = "Senior"
): RoleProfile {
  const lowerText = rawText.toLowerCase();
  const lowerTitle = title.toLowerCase();

  // Detect seniority
  let experienceLevel: SeniorityLevel = fallbackSeniority;
  if (lowerTitle.includes("staff") || lowerTitle.includes("principal")) {
    experienceLevel = "Staff";
  } else if (lowerTitle.includes("senior") || lowerTitle.includes("sr.")) {
    experienceLevel = "Senior";
  } else if (lowerTitle.includes("lead") || lowerTitle.includes("manager")) {
    experienceLevel = "Engineering Manager";
  } else if (lowerTitle.includes("junior") || lowerTitle.includes("entry") || lowerTitle.includes("associate")) {
    experienceLevel = "Junior";
  } else if (lowerTitle.includes("intern")) {
    experienceLevel = "Junior";
  }

  // Split into "preferred" section vs "required" section
  const preferredMarkers = ["preferred", "nice to have", "bonus", "plus", "desired"];
  let requiredSection = rawText;
  let preferredSection = "";

  for (const marker of preferredMarkers) {
    const markerIndex = lowerText.indexOf(marker);
    if (markerIndex !== -1) {
      requiredSection = rawText.substring(0, markerIndex);
      preferredSection = rawText.substring(markerIndex);
      break;
    }
  }

  const requiredSkills: string[] = [];
  const preferredSkills: string[] = [];
  const interviewTopicsSet = new Set<string>();

  for (const item of SKILL_CATALOG) {
    const inPreferred = item.pattern.test(preferredSection);
    const inRequired = item.pattern.test(requiredSection);

    if (inRequired) {
      requiredSkills.push(item.name);
      interviewTopicsSet.add(item.interviewTopic);
    } else if (inPreferred) {
      preferredSkills.push(item.name);
      interviewTopicsSet.add(item.interviewTopic);
    }
  }

  // If no skills matched the catalog, extract sensible fallbacks from title
  if (requiredSkills.length === 0) {
    if (lowerTitle.includes("frontend") || lowerTitle.includes("front-end")) {
      requiredSkills.push("React", "TypeScript", "JavaScript", "HTML/CSS");
      interviewTopicsSet.add("Frontend Architecture, Virtual DOM, Hooks, Performance");
    } else if (lowerTitle.includes("backend") || lowerTitle.includes("back-end")) {
      requiredSkills.push("Node.js", "PostgreSQL", "REST APIs", "System Design");
      interviewTopicsSet.add("Node.js Streams, Concurrency, and Backend Architecture");
    } else {
      requiredSkills.push("Software Engineering", "Algorithms", "System Design");
      interviewTopicsSet.add("Algorithmic Complexity, Trees, Graphs, and Dynamic Programming");
    }
  }

  // Always include Core DSA and System Design topics for technical interviews
  interviewTopicsSet.add("Data Structures & Algorithmic Problem Solving");
  if (experienceLevel === "Senior" || experienceLevel === "Staff" || experienceLevel === "Engineering Manager") {
    interviewTopicsSet.add("System Architecture, Scalability & Trade-off Analysis");
  }

  // Extract candidate responsibility sentences/bullets
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const responsibilities: string[] = [];
  for (const line of lines) {
    const cleanLine = line.replace(/^[-•*–\d.]\s*/, "").trim();
    if (cleanLine.length > 25 && cleanLine.length < 250) {
      const lowerLine = cleanLine.toLowerCase();
      if (
        lowerLine.startsWith("design") ||
        lowerLine.startsWith("build") ||
        lowerLine.startsWith("develop") ||
        lowerLine.startsWith("architect") ||
        lowerLine.startsWith("collaborate") ||
        lowerLine.startsWith("lead") ||
        lowerLine.startsWith("maintain") ||
        lowerLine.startsWith("scale") ||
        lowerLine.startsWith("own")
      ) {
        responsibilities.push(cleanLine);
        if (responsibilities.length >= 5) break;
      }
    }
  }

  if (responsibilities.length === 0) {
    responsibilities.push(
      "Architect and ship high-reliability software features",
      "Collaborate with product and cross-functional engineering teams",
      "Drive code quality, test coverage, and operational excellence"
    );
  }

  return {
    required_skills: requiredSkills,
    preferred_skills: preferredSkills,
    responsibilities,
    experience_level: experienceLevel,
    interview_topics: Array.from(interviewTopicsSet).slice(0, 6),
  };
}

/**
 * Optional server-side AI enhancement using Google Gemini structured output.
 * Gracefully returns null if the key is missing, invalid, or quota is exhausted.
 */
export async function enhanceRoleProfileWithAI(
  title: string,
  rawText: string
): Promise<{ success: boolean; data?: RoleProfile; message?: string }> {
  if (!isGeminiConfigured()) {
    return {
      success: false,
      message: "Gemini API key is not configured. Local role profile was retained.",
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY!;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const prompt = `Analyze this job posting for role "${title}". Return a JSON object with:
- required_skills: array of strings (core mandatory technical skills)
- preferred_skills: array of strings (nice to have technical skills)
- responsibilities: array of strings (3 to 5 key engineering responsibilities)
- experience_level: string (exactly one of "Junior", "Mid-Level", "Senior", "Staff", "Engineering Manager")
- interview_topics: array of strings (4 to 6 relevant technical interview topics likely to be tested)

Job Description:
${rawText.slice(0, 10000)}
`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });

    if (!response.ok) {
      return {
        success: false,
        message: `AI service temporarily unavailable (status ${response.status}). Using local analysis.`,
      };
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      return { success: false, message: "AI response was empty." };
    }

    const parsedData = JSON.parse(candidateText);
    const validated = roleProfileSchema.safeParse(parsedData);

    if (!validated.success) {
      return { success: false, message: "AI response failed schema validation." };
    }

    return {
      success: true,
      data: validated.data as RoleProfile,
      message: "Role profile successfully enhanced with AI intelligence.",
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: `AI enhancement skipped: ${err instanceof Error ? err.message : "network error"}. Local extraction active.`,
    };
  }
}
