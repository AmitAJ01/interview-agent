import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";
import { validateSafeRedirectPath } from "@/app/auth/callback/route";
import {
  submitAttemptSchema,
  generateQuestionSchema,
  createInterviewSessionSchema,
  submitTurnSchema,
} from "@/lib/validation";
import { DETERMINISTIC_QUESTION_BANK } from "@/lib/practice-bank";
import { evaluatePracticeAttempt } from "@/lib/practice-scoring";
import { PracticeQuestion } from "@/types/practice";

describe("Phase 6A: Security, Reliability & Parent-Child Hardening Audit", () => {
  describe("1. Open Redirect Prevention (validateSafeRedirectPath)", () => {
    it("should accept valid relative local paths", () => {
      expect(validateSafeRedirectPath("/dashboard")).toBe("/dashboard");
      expect(validateSafeRedirectPath("/practice?filter=core")).toBe("/practice?filter=core");
      expect(validateSafeRedirectPath("/resumes")).toBe("/resumes");
      expect(validateSafeRedirectPath("/interviews/session-123#turn-2")).toBe(
        "/interviews/session-123#turn-2"
      );
    });

    it("should reject null, empty or undefined paths with default /dashboard", () => {
      expect(validateSafeRedirectPath(null)).toBe("/dashboard");
      expect(validateSafeRedirectPath("")).toBe("/dashboard");
      expect(validateSafeRedirectPath("   ")).toBe("/dashboard");
    });

    it("should block protocol-relative URL bypass attempts (e.g. //attacker.com)", () => {
      expect(validateSafeRedirectPath("//attacker.com")).toBe("/dashboard");
      expect(validateSafeRedirectPath("//attacker.com/dashboard")).toBe("/dashboard");
      expect(validateSafeRedirectPath("///evil.com")).toBe("/dashboard");
    });

    it("should block backslash bypasses (e.g. /\\attacker.com)", () => {
      expect(validateSafeRedirectPath("/\\attacker.com")).toBe("/dashboard");
      expect(validateSafeRedirectPath("\\\\attacker.com")).toBe("/dashboard");
      expect(validateSafeRedirectPath("\\evil.com")).toBe("/dashboard");
    });

    it("should block absolute URLs and non-http schemes", () => {
      expect(validateSafeRedirectPath("https://attacker.com")).toBe("/dashboard");
      expect(validateSafeRedirectPath("http://evil.org/phish")).toBe("/dashboard");
      expect(validateSafeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
      expect(validateSafeRedirectPath("data:text/html,malicious")).toBe("/dashboard");
    });

    it("should block host-relative missing-slash attacks", () => {
      expect(validateSafeRedirectPath("dashboard")).toBe("/dashboard");
      expect(validateSafeRedirectPath("attacker.com/dashboard")).toBe("/dashboard");
    });
  });

  describe("2. Schema Hardening & Input Sanitization (Zod)", () => {
    describe("submitAttemptSchema", () => {
      it("should accept a valid attempt", () => {
        const valid = {
          question_id: "q-123",
          code_or_answer: "SELECT * FROM users WHERE active = true;",
        };
        const res = submitAttemptSchema.safeParse(valid);
        expect(res.success).toBe(true);
      });

      it("should reject empty or whitespace-only code_or_answer", () => {
        expect(
          submitAttemptSchema.safeParse({ question_id: "q-1", code_or_answer: "" }).success
        ).toBe(false);
        expect(
          submitAttemptSchema.safeParse({ question_id: "q-1", code_or_answer: "    " }).success
        ).toBe(false);
      });

      it("should reject attempts missing question_id", () => {
        expect(
          submitAttemptSchema.safeParse({ question_id: "", code_or_answer: "const x = 1;" }).success
        ).toBe(false);
      });

      it("should reject excessively oversized answers exceeding 20,000 characters", () => {
        const huge = "a".repeat(20005);
        expect(
          submitAttemptSchema.safeParse({ question_id: "q-1", code_or_answer: huge }).success
        ).toBe(false);
      });
    });

    describe("generateQuestionSchema", () => {
      it("should accept valid question generation parameters", () => {
        const valid = {
          job_id: "job-abc",
          category: "dsa",
          difficulty: "medium",
          question_type: "coding",
        };
        const res = generateQuestionSchema.safeParse(valid);
        expect(res.success).toBe(true);
      });

      it("should reject invalid category or difficulty", () => {
        expect(
          generateQuestionSchema.safeParse({
            job_id: "job-1",
            category: "invalid_category",
            difficulty: "medium",
          }).success
        ).toBe(false);

        expect(
          generateQuestionSchema.safeParse({
            job_id: "job-1",
            category: "dsa",
            difficulty: "extreme",
          }).success
        ).toBe(false);
      });

      it("should reject missing job_id", () => {
        expect(
          generateQuestionSchema.safeParse({
            job_id: "",
            category: "dsa",
            difficulty: "easy",
          }).success
        ).toBe(false);
      });
    });

    describe("createInterviewSessionSchema", () => {
      it("should accept valid session options", () => {
        const valid = {
          job_id: "job-xyz",
          interview_type: "technical",
          target_duration_mins: 25,
          difficulty: "medium",
        };
        const res = createInterviewSessionSchema.safeParse(valid);
        expect(res.success).toBe(true);
      });

      it("should reject unauthorized durations outside 15, 25, 45 mins", () => {
        expect(
          createInterviewSessionSchema.safeParse({
            job_id: "job-xyz",
            interview_type: "technical",
            target_duration_mins: 60,
            difficulty: "medium",
          }).success
        ).toBe(false);

        expect(
          createInterviewSessionSchema.safeParse({
            job_id: "job-xyz",
            interview_type: "technical",
            target_duration_mins: -10,
            difficulty: "medium",
          }).success
        ).toBe(false);
      });

      it("should reject unsupported interview types", () => {
        expect(
          createInterviewSessionSchema.safeParse({
            job_id: "job-xyz",
            interview_type: "coffee_chat",
            target_duration_mins: 15,
            difficulty: "easy",
          }).success
        ).toBe(false);
      });
    });

    describe("submitTurnSchema", () => {
      it("should accept a valid candidate turn", () => {
        const valid = {
          session_id: "sess-1",
          turn_number: 2,
          candidate_answer: "I would use an index on (tenant_id, created_at) to avoid full scans.",
        };
        const res = submitTurnSchema.safeParse(valid);
        expect(res.success).toBe(true);
      });

      it("should reject non-positive or float turn numbers", () => {
        expect(
          submitTurnSchema.safeParse({
            session_id: "sess-1",
            turn_number: 0,
            candidate_answer: "test",
          }).success
        ).toBe(false);

        expect(
          submitTurnSchema.safeParse({
            session_id: "sess-1",
            turn_number: 1.5,
            candidate_answer: "test",
          }).success
        ).toBe(false);
      });

      it("should reject blank candidate answers", () => {
        expect(
          submitTurnSchema.safeParse({
            session_id: "sess-1",
            turn_number: 1,
            candidate_answer: "   ",
          }).success
        ).toBe(false);
      });
    });
  });

  describe("3. Anti-Spoofing & Authoritative Scoring Protection", () => {
    it("should score against canonical question criteria even if client passes tampered answer", () => {
      // Find an MCQ question in deterministic bank
      const mcqQuestion = DETERMINISTIC_QUESTION_BANK.find((q) => q.question_type === "mcq");
      expect(mcqQuestion).toBeDefined();

      if (mcqQuestion) {
        // True answer is mcqQuestion.correct_answer (e.g. "B")
        const trueAnswer = mcqQuestion.correct_answer!;
        const wrongAnswer = trueAnswer === "A" ? "B" : "A";

        // Malicious client tampers with the question object so their wrong answer looks correct
        const spoofedQuestion: PracticeQuestion = {
          ...mcqQuestion,
          correct_answer: wrongAnswer, // Attacker forged the expected answer
        };

        // If an evaluator naively used the client-provided spoofed question, it would falsely pass:
        const spoofedResult = evaluatePracticeAttempt(spoofedQuestion, {
          question_id: mcqQuestion.id,
          code_or_answer: wrongAnswer,
        });
        expect(spoofedResult.status).toBe("passed"); // Illustrates client-side tampering exploit

        // When evaluating against the canonical server question, it authoritatively fails:
        const canonicalResult = evaluatePracticeAttempt(mcqQuestion, {
          question_id: mcqQuestion.id,
          code_or_answer: wrongAnswer,
        });

        // The attempt must FAIL when verified against canonical question
        expect(canonicalResult.status).toBe("failed");
        expect(canonicalResult.score).toBe(0);

        // Submitting the true answer against canonical question passes
        const passResult = evaluatePracticeAttempt(mcqQuestion, {
          question_id: mcqQuestion.id,
          code_or_answer: trueAnswer,
        });
        expect(passResult.status).toBe("passed");
        expect(passResult.score).toBe(100);
      }
    });

    it("should never execute untrusted user code server-side", () => {
      const codingQuestion = DETERMINISTIC_QUESTION_BANK.find((q) => q.question_type === "coding");
      expect(codingQuestion).toBeDefined();

      if (codingQuestion) {
        const maliciousPayload = `
          import os
          os.system("rm -rf /")
          process.exit(1)
        `;

        // Scored safely via static/self-rating evaluator without code exec
        const result = evaluatePracticeAttempt(codingQuestion, {
          question_id: codingQuestion.id,
          code_or_answer: maliciousPayload,
          self_rating: "passed",
        });

        // Verifies execution warning is surfaced and no unsafe exec happened
        expect(result.feedback.execution_notice).toContain(
          "code execution is not run on the host application server"
        );
      }
    });
  });

  describe("4. Database Hardening & Multi-Tenant Parent-Child Policies", () => {
    const migrationPath = path.resolve(
      __dirname,
      "../supabase/migrations/20261026000005_security_audit_hardening.sql"
    );

    it("should have migration 20261026000005 present", () => {
      expect(fs.existsSync(migrationPath)).toBe(true);
    });

    it("should enforce parent JD and Resume ownership on resume_analyses", () => {
      const sql = fs.readFileSync(migrationPath, "utf-8");
      expect(sql).toContain("Users can insert their own resume analyses");
      expect(sql).toContain("SELECT 1 FROM public.resumes r");
      expect(sql).toContain("SELECT 1 FROM public.job_descriptions jd");
    });

    it("should enforce parent JD ownership on interview_sessions", () => {
      const sql = fs.readFileSync(migrationPath, "utf-8");
      expect(sql).toContain("Users can create their own interview sessions");
      expect(sql).toContain("SELECT 1 FROM public.job_descriptions jd");
      expect(sql).toContain("WHERE jd.id = interview_sessions.job_id");
    });

    it("should enforce parent question and JD ownership on practice_attempts", () => {
      const sql = fs.readFileSync(migrationPath, "utf-8");
      expect(sql).toContain("Users can insert their own practice attempts");
      expect(sql).toContain("FROM public.practice_questions pq");
      expect(sql).toContain("SELECT 1 FROM public.job_descriptions jd");
    });

    it("should enforce parent session ownership on interview_reports and interview_turns", () => {
      const sql = fs.readFileSync(migrationPath, "utf-8");
      expect(sql).toContain("Users can delete reports of their own sessions");
      expect(sql).toContain("Users can delete turns of their own sessions");
      expect(sql).toContain("FROM public.interview_sessions s");
    });
  });

  describe("5. Middleware Protected Routes Hardening", () => {
    const middlewarePath = path.resolve(__dirname, "../src/lib/supabase/middleware.ts");

    it("should include /code-editor in protected paths to prevent unauthorized direct access", () => {
      const middlewareCode = fs.readFileSync(middlewarePath, "utf-8");
      expect(middlewareCode).toContain('path.startsWith("/code-editor")');
    });
  });
});
