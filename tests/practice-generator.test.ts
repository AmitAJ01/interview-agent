import { describe, it, expect } from "vitest";
import {
  practiceQuestionGeneratedSchema,
  generatePracticeQuestion,
} from "@/lib/practice-generator";
import { DETERMINISTIC_QUESTION_BANK } from "@/lib/practice-bank";
import { JobDescription } from "@/types/database";

const MOCK_JD: JobDescription = {
  id: "jd-practice-test",
  user_id: "user-practice-test",
  title: "Staff Distributed Systems Engineer",
  company: "Stripe",
  location: "San Francisco, CA",
  employment_type: "Full-time",
  seniority_level: "Staff",
  status: "active",
  raw_text: "Seeking a Staff Engineer experienced in Kafka, PostgreSQL, and High-Throughput distributed ledger architectures.",
  parsed_skills: ["Kafka", "PostgreSQL", "Distributed Systems", "TypeScript"],
  requirements: {
    required_skills: ["Kafka", "PostgreSQL", "Distributed Systems"],
    preferred_skills: ["Go", "Redis"],
    responsibilities: ["Lead payment ledger architecture"],
    seniority: "Staff",
  },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("Practice Question Generator & Schema Validation", () => {
  describe("practiceQuestionGeneratedSchema", () => {
    it("validates a compliant generated coding question", () => {
      const validPayload = {
        title: "Distributed Rate Limiter",
        prompt: "Design a sliding window rate limiter that handles concurrent token consumption.",
        constraints: ["1 <= maxRequests <= 10000"],
        examples: [{ input: "reqs=[1,2]", output: "[true,true]", explanation: "Fits in window" }],
        starter_code: { typescript: "class Limiter {}" },
        test_cases: [{ id: "tc-1", input: "1,2", expected_output: "true,true" }],
        hints: ["Use a timestamp queue"],
        solution_explanation: "Evicts expired timestamps using sliding window deque in O(1) amortized time.",
        tags: ["Distributed Systems", "Concurrency"],
      };

      const result = practiceQuestionGeneratedSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it("validates a compliant MCQ question", () => {
      const validMcq = {
        title: "ACID Isolation Levels",
        prompt: "Which anomaly is prevented at Repeatable Read but permitted at Read Committed?",
        constraints: [],
        examples: [],
        mcq_options: [
          { id: "A", text: "Dirty Read" },
          { id: "B", text: "Non-Repeatable Read" },
        ],
        correct_answer: "B",
        hints: ["Think about re-reading the same record"],
        solution_explanation: "Repeatable read uses snapshot or locks to guarantee deterministic reads.",
        tags: ["DBMS", "ACID"],
      };

      const result = practiceQuestionGeneratedSchema.safeParse(validMcq);
      expect(result.success).toBe(true);
    });

    it("rejects questions with too-short prompt or title", () => {
      const invalid = {
        title: "Q", // Too short
        prompt: "Fix it", // Too short
        solution_explanation: "Answer",
      };

      const result = practiceQuestionGeneratedSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe("Deterministic Question Bank Quality & Coverage", () => {
    it("covers all 4 technical categories (DSA, Core CS, SQL, Role-Specific)", () => {
      const categories = new Set(DETERMINISTIC_QUESTION_BANK.map((q) => q.category));
      expect(categories.has("dsa")).toBe(true);
      expect(categories.has("core_cs")).toBe(true);
      expect(categories.has("sql")).toBe(true);
      expect(categories.has("role_specific")).toBe(true);
    });

    it("covers multiple difficulties and question types", () => {
      const types = new Set(DETERMINISTIC_QUESTION_BANK.map((q) => q.question_type));
      expect(types.has("coding")).toBe(true);
      expect(types.has("conceptual")).toBe(true);
      expect(types.has("mcq")).toBe(true);

      const difficulties = new Set(DETERMINISTIC_QUESTION_BANK.map((q) => q.difficulty));
      expect(difficulties.has("easy")).toBe(true);
      expect(difficulties.has("medium")).toBe(true);
      expect(difficulties.has("hard")).toBe(true);
    });

    it("ensures every question has hints, comprehensive explanations, and tags", () => {
      for (const q of DETERMINISTIC_QUESTION_BANK) {
        expect(q.title.length).toBeGreaterThan(5);
        expect(q.prompt.length).toBeGreaterThan(20);
        expect(q.solution_explanation.length).toBeGreaterThan(20);
        expect(q.tags.length).toBeGreaterThanOrEqual(1);
        expect(q.hints.length).toBeGreaterThanOrEqual(1);

        if (q.question_type === "mcq") {
          expect(q.mcq_options?.length).toBeGreaterThanOrEqual(2);
          expect(q.correct_answer).toBeDefined();
        }
      }
    });
  });

  describe("Graceful Fallback & Deterministic Bank Transparency", () => {
    it("transparently labels deterministic bank fallback rather than claiming fake AI generation", async () => {
      // Test fallback behavior
      const question = await generatePracticeQuestion(MOCK_JD, {
        job_id: MOCK_JD.id,
        category: "sql",
        difficulty: "medium",
        question_type: "coding",
      });

      expect(question).toBeDefined();
      expect(question.category).toBe("sql");
      expect(question.difficulty).toBe("medium");
      // Must not falsely claim AI generation if falling back to bank
      if (!question.is_ai_generated) {
        expect(question.source_label).toMatch(/Deterministic Question Bank/i);
      }
    });
  });
});
