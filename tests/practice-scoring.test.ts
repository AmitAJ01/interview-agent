import { describe, it, expect } from "vitest";
import { evaluatePracticeAttempt } from "@/lib/practice-scoring";
import { PracticeQuestion } from "@/types/practice";

const MOCK_MCQ_QUESTION: PracticeQuestion = {
  id: "test-mcq",
  job_id: null,
  category: "core_cs",
  difficulty: "medium",
  question_type: "mcq",
  title: "DBMS ACID Isolation Levels",
  prompt: "Which anomaly is prevented at Repeatable Read but allowed at Read Committed?",
  constraints: [],
  examples: [],
  test_cases: [],
  mcq_options: [
    { id: "A", text: "Dirty Read" },
    { id: "B", text: "Non-Repeatable Read" },
    { id: "C", text: "Dirty Write" },
  ],
  correct_answer: "B",
  hints: ["Consider re-reading the same row in a single transaction."],
  solution_explanation: "Repeatable Read locks rows or takes snapshot to prevent non-repeatable reads.",
  tags: ["DBMS", "Transactions"],
  created_at: new Date().toISOString(),
  is_ai_generated: false,
};

const MOCK_CODING_QUESTION: PracticeQuestion = {
  id: "test-coding",
  job_id: null,
  category: "dsa",
  difficulty: "medium",
  question_type: "coding",
  title: "Sliding Window Rate Limiter",
  prompt: "Design a sliding window rate limiter.",
  constraints: ["1 <= maxRequests <= 1000"],
  examples: [],
  test_cases: [
    { id: "tc-1", input: "reqs=[1, 2, 3]", expected_output: "[true, true, false]" },
  ],
  hints: ["Use a queue to track timestamps."],
  solution_explanation: "Evict expired timestamps in O(1) amortized time.",
  tags: ["Sliding Window", "Queue"],
  created_at: new Date().toISOString(),
  is_ai_generated: false,
};

const MOCK_CONCEPTUAL_QUESTION: PracticeQuestion = {
  id: "test-conceptual",
  job_id: null,
  category: "role_specific",
  difficulty: "hard",
  question_type: "conceptual",
  title: "Transactional Outbox with Kafka",
  prompt: "Explain how the transactional outbox pattern prevents dual-write inconsistencies.",
  constraints: [],
  examples: [],
  test_cases: [],
  hints: [],
  solution_explanation: "Atomic local DB insert into entity and outbox table.",
  tags: ["Kafka", "Outbox Pattern", "Idempotency"],
  created_at: new Date().toISOString(),
  is_ai_generated: false,
};

describe("Practice Scoring & Safe Evaluation Engine", () => {
  describe("MCQ Objective Evaluation", () => {
    it("awards 100 points and 'passed' status for exact correct option", () => {
      const result = evaluatePracticeAttempt(MOCK_MCQ_QUESTION, {
        question_id: MOCK_MCQ_QUESTION.id,
        code_or_answer: "B",
      });

      expect(result.status).toBe("passed");
      expect(result.score).toBe(100);
      expect(result.feedback.summary).toContain("Correct");
    });

    it("handles lowercase input (case-insensitive) correctly", () => {
      const result = evaluatePracticeAttempt(MOCK_MCQ_QUESTION, {
        question_id: MOCK_MCQ_QUESTION.id,
        code_or_answer: "b",
      });

      expect(result.status).toBe("passed");
      expect(result.score).toBe(100);
    });

    it("awards 0 points and 'failed' status for incorrect option with clear explanation", () => {
      const result = evaluatePracticeAttempt(MOCK_MCQ_QUESTION, {
        question_id: MOCK_MCQ_QUESTION.id,
        code_or_answer: "A",
      });

      expect(result.status).toBe("failed");
      expect(result.score).toBe(0);
      expect(result.feedback.summary).toContain("correct answer is option B");
    });
  });

  describe("Coding Safe Non-Executing Self-Verification Mode", () => {
    it("never executes untrusted code on the server and provides execution safety notice", () => {
      const maliciousPayload = `process.exit(1); require('fs').unlinkSync('/');`;
      const result = evaluatePracticeAttempt(MOCK_CODING_QUESTION, {
        question_id: MOCK_CODING_QUESTION.id,
        code_or_answer: maliciousPayload,
        self_rating: "passed",
      });

      expect(result.feedback.execution_notice).toBeDefined();
      expect(result.feedback.execution_notice).toContain("not run on the host application server");
      expect(result.status).toBe("passed");
      expect(result.score).toBe(100);
    });

    it("reflects user's self_rating accurately", () => {
      const resPartial = evaluatePracticeAttempt(MOCK_CODING_QUESTION, {
        question_id: MOCK_CODING_QUESTION.id,
        code_or_answer: "class RateLimiter {}",
        self_rating: "partially_passed",
      });
      expect(resPartial.status).toBe("partially_passed");
      expect(resPartial.score).toBe(65);

      const resFail = evaluatePracticeAttempt(MOCK_CODING_QUESTION, {
        question_id: MOCK_CODING_QUESTION.id,
        code_or_answer: "class RateLimiter {}",
        self_rating: "failed",
      });
      expect(resFail.status).toBe("failed");
      expect(resFail.score).toBe(30);
    });
  });

  describe("Conceptual Technical Evaluation", () => {
    it("fails answers that are too brief to demonstrate technical depth", () => {
      const result = evaluatePracticeAttempt(MOCK_CONCEPTUAL_QUESTION, {
        question_id: MOCK_CONCEPTUAL_QUESTION.id,
        code_or_answer: "It uses a table.",
      });

      expect(result.status).toBe("failed");
      expect(result.score).toBeLessThan(50);
      expect(result.feedback.summary).toContain("too brief");
    });

    it("identifies covered and missed key concepts from question tags", () => {
      const detailedAnswer = `We use a local database transaction following the transactional outbox pattern to write both the business entity and an outbox event atomically. A CDC relay like Debezium or a polling publisher reads from the outbox table and dispatches events to Kafka. To prevent duplicates, consumers enforce idempotency using unique idempotency keys.`;

      const result = evaluatePracticeAttempt(MOCK_CONCEPTUAL_QUESTION, {
        question_id: MOCK_CONCEPTUAL_QUESTION.id,
        code_or_answer: detailedAnswer,
      });

      expect(result.status).toBe("passed");
      expect(result.score).toBeGreaterThanOrEqual(70);
      expect(result.feedback.key_concepts_covered).toBeDefined();
      expect(result.feedback.key_concepts_covered).toContain("Kafka");
      expect(result.feedback.key_concepts_covered).toContain("Outbox Pattern");
      expect(result.feedback.key_concepts_covered).toContain("Idempotency");
    });
  });
});
