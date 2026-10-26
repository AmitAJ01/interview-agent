import { describe, it, expect } from "vitest";
import {
  analyzeResumeLocally,
  resumeAnalysisReportSchema,
} from "@/lib/resume-analyzer";
import { JobDescription } from "@/types/database";

const MOCK_JD: JobDescription = {
  id: "jd-test-1",
  user_id: "user-test-1",
  title: "Senior Backend Engineer",
  company: "Fintech Co",
  location: "San Francisco, CA",
  employment_type: "Full-time",
  seniority_level: "Senior",
  status: "active",
  raw_text: "We are seeking a Senior Backend Engineer proficient in TypeScript, PostgreSQL, and Kafka for streaming financial ledgers.",
  parsed_skills: ["TypeScript", "PostgreSQL", "Kafka", "Redis"],
  requirements: {
    required_skills: ["TypeScript", "PostgreSQL", "Kafka"],
    preferred_skills: ["Redis", "Kubernetes"],
    responsibilities: ["Scale database layers", "Architect distributed streaming pipelines"],
    seniority: "Senior",
  },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const SAMPLE_RESUME_WITH_EVIDENCE = `
Alex Rivera - Staff Engineer
SUMMARY:
Experienced software engineer with 7+ years of experience in distributed systems.

TECHNICAL SKILLS:
Languages & Frameworks: TypeScript, Node.js, Python, React.
Databases: PostgreSQL, Redis, Elasticsearch.

EXPERIENCE:
Staff Software Engineer at Acme Cloud (2021 - Present)
- Architected enterprise web apps using TypeScript, React 18, and Next.js.
- Designed normalized schemas, automated migrations, and optimized query plans for PostgreSQL.
- Responsible for microservice caching layers utilizing Redis clusters.
- Led decoupling of monolithic monolith into asynchronous services.
`;

describe("Resume Intelligence Analyzer", () => {
  describe("analyzeResumeLocally ($0 deterministic engine)", () => {
    it("extracts matching skills and provides exact resume evidence quotes", () => {
      const report = analyzeResumeLocally(SAMPLE_RESUME_WITH_EVIDENCE, MOCK_JD);

      expect(report.match_score).toBeGreaterThan(0);
      expect(report.match_score).toBeLessThanOrEqual(100);

      // TypeScript and PostgreSQL must match
      const tsMatch = report.matching_skills.find((m) => m.skill === "TypeScript");
      expect(tsMatch).toBeDefined();
      expect(tsMatch?.evidence_quote).toMatch(/TypeScript/i);

      const pgMatch = report.matching_skills.find((m) => m.skill === "PostgreSQL");
      expect(pgMatch).toBeDefined();
      expect(pgMatch?.evidence_quote).toMatch(/PostgreSQL/i);
    });

    it("strictly flags missing requirements without claiming candidate lacks competence (anti-hallucination)", () => {
      const report = analyzeResumeLocally(SAMPLE_RESUME_WITH_EVIDENCE, MOCK_JD);

      // Kafka is in JD requirements but NOT in the resume
      const kafkaGap = report.missing_skills.find((m) => m.skill === "Kafka");
      expect(kafkaGap).toBeDefined();
      expect(kafkaGap?.importance).toBe("must_have");
      // The note must distinguish lack of evidence from lack of skill
      expect(kafkaGap?.note).toContain("No explicit mention or evidence of \"Kafka\"");
    });

    it("truthfully improves resume bullet points without inventing fabricated achievements", () => {
      const report = analyzeResumeLocally(SAMPLE_RESUME_WITH_EVIDENCE, MOCK_JD);

      expect(report.improvement_suggestions.length).toBeGreaterThan(0);
      const suggestion = report.improvement_suggestions[0];
      expect(suggestion.original_bullet).toBeDefined();
      expect(suggestion.truthful_revision).toBeDefined();
      expect(suggestion.impact_explanation).toBeDefined();
      // Should not contain wild fabricated stats
      expect(suggestion.impact_explanation).toMatch(/clarifies|articulates|quantifies|grounded/i);
    });

    it("generates targeted technical interview questions grounded in verified resume experience and gaps", () => {
      const report = analyzeResumeLocally(SAMPLE_RESUME_WITH_EVIDENCE, MOCK_JD);

      expect(report.generated_questions.length).toBeGreaterThanOrEqual(1);
      for (const q of report.generated_questions) {
        expect(q.question).toBeDefined();
        expect(q.rationale).toBeDefined();
        expect(q.topic).toBeDefined();
        expect(["medium", "hard"]).toContain(q.difficulty);
      }
    });

    it("conforms fully to the structured report schema", () => {
      const report = analyzeResumeLocally(SAMPLE_RESUME_WITH_EVIDENCE, MOCK_JD);
      const validation = resumeAnalysisReportSchema.safeParse(report);
      expect(validation.success).toBe(true);
    });
  });

  describe("resumeAnalysisReportSchema", () => {
    it("validates a compliant structured report", () => {
      const validPayload = {
        match_score: 85,
        summary: "Strong candidate matching core backend requirements.",
        matching_skills: [
          { skill: "PostgreSQL", evidence_quote: "Optimized PostgreSQL indexes", relevance: "core" as const },
        ],
        missing_skills: [
          { skill: "Kafka", importance: "must_have" as const, note: "No evidence found in resume" },
        ],
        project_relevance: [
          {
            project_or_role: "Fintech Co Senior Backend",
            alignment_rating: "high" as const,
            strengths: "Database optimization",
            recommendations: "Add streaming experience",
          },
        ],
        improvement_suggestions: [
          {
            original_bullet: "Worked on APIs",
            truthful_revision: "Architected RESTful APIs with latency profiling",
            impact_explanation: "Enhances clarity without false claims",
          },
        ],
        generated_questions: [
          {
            question: "How do you handle connection pooling?",
            rationale: "Tests PostgreSQL depth",
            topic: "Database",
            difficulty: "medium" as const,
          },
        ],
      };

      const result = resumeAnalysisReportSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it("rejects invalid score or missing fields", () => {
      const invalidPayload = {
        match_score: 150, // Out of bounds
        summary: "Test",
        matching_skills: [],
      };

      const result = resumeAnalysisReportSchema.safeParse(invalidPayload);
      expect(result.success).toBe(false);
    });
  });
});
