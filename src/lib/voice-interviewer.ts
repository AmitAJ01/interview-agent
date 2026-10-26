/**
 * Browser-Native Voice Interviewer Service
 * Utilizes Web Speech API (SpeechSynthesis & SpeechRecognition) for $0 zero-cost voice delivery.
 */

export interface VoiceInterviewerState {
  isSupported: boolean;
  isRecognitionSupported: boolean;
  isSynthesisSupported: boolean;
  isVoiceMode: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  selectedVoice: SpeechSynthesisVoice | null;
  errorMessage: string | null;
}

/**
 * Prepares raw transcript text for natural speech synthesis.
 * Strips markdown asterisks, backticks, hashes, and formatting artifacts
 * so the browser voice sounds fluid, natural, and conversational without pronouncing syntax.
 */
export function prepareTextForSpeech(rawText: string): string {
  if (!rawText) return "";

  return (
    rawText
      // Remove code blocks
      .replace(/```[\s\S]*?```/g, " code block omitted. ")
      // Convert common Big-O expressions to spoken words
      .replace(/O\(1\)/gi, "O of 1")
      .replace(/O\(n\)/gi, "O of n")
      .replace(/O\(n\s*\^\s*2\)/gi, "O of n squared")
      .replace(/O\(log\s*n\)/gi, "O of log n")
      .replace(/O\(n\s*log\s*n\)/gi, "O of n log n")
      // Remove markdown bold / italic
      .replace(/(\*\*|__)(.*?)\1/g, "$2")
      .replace(/(\*|_)(.*?)\1/g, "$2")
      // Remove markdown headers (#, ##, ###)
      .replace(/^\s*#{1,6}\s+/gm, "")
      // Remove markdown list bullets and dashes
      .replace(/^\s*[-*+]\s+/gm, "")
      // Remove inline code backticks
      .replace(/`([^`]+)`/g, "$1")
      // Remove generic type brackets or angle brackets for clean speech
      .replace(/[<>]/g, "")
      // Remove blockquotes
      .replace(/^\s*>\s+/gm, "")
      // Normalize whitespace and newlines into natural speech pauses
      .replace(/\n{2,}/g, ". ")
      .replace(/\n/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}

/**
 * Detects whether the current environment supports browser SpeechSynthesis.
 */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Detects whether the current environment supports browser SpeechRecognition.
 */
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

/**
 * Selects the best available English voice from the browser's installed voices.
 * Prefers natural or high-quality English voices, falling back to any available English voice.
 */
export function selectBestEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith("en")
  );

  if (englishVoices.length === 0) {
    return voices.find((v) => v.default) || voices[0] || null;
  }

  // Prioritize natural or modern system voices if available
  const preferredQuality = englishVoices.find((v) => {
    const name = v.name.toLowerCase();
    return (
      name.includes("natural") ||
      name.includes("online") ||
      name.includes("google") ||
      name.includes("samantha") ||
      name.includes("daniel") ||
      name.includes("karen") ||
      name.includes("premium")
    );
  });

  if (preferredQuality) return preferredQuality;

  // Fallback to default English voice or first English voice
  return englishVoices.find((v) => v.default) || englishVoices[0] || null;
}

/**
 * Extracts key technical concepts from candidate answers to ground follow-up questions
 * in both the deterministic engine and live AI evaluation.
 */
export function extractAnswerConcepts(candidateAnswer: string): string[] {
  if (!candidateAnswer) return [];

  const text = candidateAnswer.toLowerCase();
  const concepts: string[] = [];

  const conceptPatterns: Array<{ name: string; pattern: RegExp }> = [
    { name: "hash map", pattern: /\b(hash\s*map|hashmap|hash\s*table|dictionary)\b/i },
    { name: "caching", pattern: /\b(cache|redis|memcached|caching|cdn|ttl)\b/i },
    { name: "database persistence", pattern: /\b(database|databases|postgres|postgresql|sql|nosql|mysql|sqlite)\b/i },
    { name: "database indexing", pattern: /\b(index|indexes|indexing|b-tree|b\+tree|gin|gist)\b/i },
    { name: "database transactions", pattern: /\b(transaction|transactions|acid|isolation|rollback|commit)\b/i },
    { name: "message queues", pattern: /\b(queue|queues|kafka|rabbitmq|sqs|event-driven|pub-sub|pubsub)\b/i },
    { name: "concurrency & locks", pattern: /\b(concurrency|concurrent|lock|locks|locking|mutex|semaphore|deadlock|deadlocks|race condition|race conditions)\b/i },
    { name: "sharding & partitioning", pattern: /\b(sharding|shard|partition|partitioning|replication|replica)\b/i },
    { name: "time complexity", pattern: /\b(o\(|complexity|big-o|latency|throughput|linear time|logarithmic)\b/i },
    { name: "microservices", pattern: /\b(microservice|microservices|monolith|grpc|rest|api gateway)\b/i },
    { name: "idempotency", pattern: /\b(idempotent|idempotency|idempotency key)\b/i },
    { name: "failure modes", pattern: /\b(failover|fallback|circuit breaker|timeout|retry|partition tolerance)\b/i },
    { name: "observability", pattern: /\b(metrics|prometheus|grafana|tracing|telemetry|logging|sli|slo)\b/i },
  ];

  for (const item of conceptPatterns) {
    if (item.pattern.test(text)) {
      concepts.push(item.name);
    }
  }

  return concepts;
}

/**
 * Technical follow-up question template grounded in extracted concept.
 */
export interface GroundedFollowUp {
  acknowledgment: string;
  question: string;
  topic: string;
}

/**
 * Deterministically constructs a relevant, professional follow-up question
 * grounded directly in the concepts the candidate mentioned.
 */
export function getGroundedFollowUpForConcepts(
  concepts: string[],
  stageIndex: number
): GroundedFollowUp {
  if (concepts.includes("hash map")) {
    return {
      acknowledgment: "Got it. A hash map gives you constant-time expected lookups.",
      question:
        "Why did you choose a hash map over a balanced tree for this scenario, and what are the time and space complexity trade-offs under hash collision or resizing bursts?",
      topic: "Data Structures & Complexity Trade-Offs",
    };
  }

  if (concepts.includes("caching")) {
    return {
      acknowledgment: "Understood on introducing a caching layer.",
      question:
        "How would you handle cache invalidation and mitigate cache stampede when critical keys expire under peak write throughput?",
      topic: "Caching Strategies & Invalidation",
    };
  }

  if (concepts.includes("message queues")) {
    return {
      acknowledgment: "Fair point on using an asynchronous message queue to decouple services.",
      question:
        "How do you guarantee at-least-once message processing without consumer side-effects or duplicate charges if a network partition occurs?",
      topic: "Asynchronous Pipelines & Idempotency",
    };
  }

  if (concepts.includes("concurrency & locks")) {
    return {
      acknowledgment: "Right, managing concurrent access and shared state is essential here.",
      question:
        "What are the operational trade-offs between optimistic concurrency control and pessimistic row locks in this workflow?",
      topic: "Concurrency Control & Lock Contention",
    };
  }

  if (concepts.includes("database indexing") || concepts.includes("database transactions")) {
    return {
      acknowledgment: "Understood on your database persistence design.",
      question:
        "What composite indexing strategy would you implement to prevent sequential table scans, and how does that affect write performance?",
      topic: "Database Indexing & Persistence",
    };
  }

  if (concepts.includes("sharding & partitioning")) {
    return {
      acknowledgment: "Makes sense regarding data partitioning across nodes.",
      question:
        "What shard key would you select to avoid hot partitions, and how would cross-shard queries be coordinated?",
      topic: "Distributed Sharding & Partitions",
    };
  }

  if (concepts.includes("idempotency")) {
    return {
      acknowledgment: "Good call on designing for idempotency.",
      question:
        "Where do you store and validate idempotency keys, and how do you handle in-flight duplicate requests arriving concurrently?",
      topic: "Idempotent API Design",
    };
  }

  if (concepts.includes("failure modes")) {
    return {
      acknowledgment: "Understood. Resiliency under failure is critical.",
      question:
        "If a downstream dependency experiences degraded latency, how do your timeouts and circuit breakers prevent thread pool exhaustion?",
      topic: "Fault Tolerance & Cascade Mitigation",
    };
  }

  // Fallback progression if no specific keyword matched
  const fallbackList: GroundedFollowUp[] = [
    {
      acknowledgment: "Understood. That gives a helpful high-level framing.",
      question:
        "Could you walk me through the specific trade-offs of this approach and explain how the system behaves under heavy load?",
      topic: "Architecture Trade-Offs",
    },
    {
      acknowledgment: "Got it. Let's dig deeper into the concrete implementation.",
      question:
        "What edge cases or failure modes would you watch for in production, and how would you verify correctness?",
      topic: "Production Edge Cases & Verification",
    },
    {
      acknowledgment: "Fair points on the core design.",
      question:
        "How would you measure the time and space complexity bounds of your chosen solution?",
      topic: "Complexity Analysis",
    },
  ];

  return fallbackList[stageIndex % fallbackList.length];
}
