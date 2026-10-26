import { describe, it, expect } from "vitest";
import {
  buildInterviewPlan,
  generateOpeningQuestion,
  agentTurnResponseSchema,
  processNextTurn,
} from "@/lib/interview-engine";
import { interviewReportGeneratedSchema, synthesizeFinalReport } from "@/lib/interview-evaluator";
import { TextMvpVoiceProvider } from "@/lib/voice-agent-provider";
import { JobDescription } from "@/types/database";
import { InterviewSessionRecord, InterviewTurnRecord } from "@/types/interview";

const MOCK_JD: JobDescription = {
  id: "jd-int-test",
  user_id: "user-int-test",
  title: "Principal Infrastructure Engineer",
  company: "Stripe",
  location: "San Francisco, CA",
  employment_type: "Full-time",
  seniority_level: "Principal",
  status: "active",
  raw_text: "Seeking a Principal Infrastructure Engineer to design multi-region fault tolerance, distributed ledger consensus, and high-throughput Kafka streaming pipelines.",
  parsed_skills: ["Distributed Systems", "Kafka", "PostgreSQL", "Go"],
  requirements: ["Distributed Systems", "Fault Tolerance"],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("AI Interview Agent & State Machine", () => {
  describe("buildInterviewPlan & Question Calibration", () => {
    it("allocates correct turn counts based on target duration", () => {
      const plan15 = buildInterviewPlan(MOCK_JD, {
        job_id: MOCK_JD.id,
        interview_type: "mixed",
        target_duration_mins: 15,
        difficulty: "hard",
      });
      expect(plan15.total_turns).toBe(3);
      expect(plan15.steps.length).toBe(3);

      const plan25 = buildInterviewPlan(MOCK_JD, {
        job_id: MOCK_JD.id,
        interview_type: "system_design",
        target_duration_mins: 25,
        difficulty: "hard",
      });
      expect(plan25.total_turns).toBe(5);
      expect(plan25.steps.length).toBe(5);

      const plan45 = buildInterviewPlan(MOCK_JD, {
        job_id: MOCK_JD.id,
        interview_type: "technical",
        target_duration_mins: 45,
        difficulty: "hard",
      });
      expect(plan45.total_turns).toBe(7);
      expect(plan45.steps.length).toBe(7);
    });

    it("synthesizes calibrated opening questions grounded in company and role", () => {
      const plan = buildInterviewPlan(MOCK_JD, {
        job_id: MOCK_JD.id,
        interview_type: "system_design",
        target_duration_mins: 25,
        difficulty: "hard",
      });

      const openingWithoutResume = generateOpeningQuestion(plan, MOCK_JD);
      expect(openingWithoutResume).toContain(MOCK_JD.title);
      expect(openingWithoutResume).toContain(MOCK_JD.company);

      const openingWithResume = generateOpeningQuestion(
        plan,
        MOCK_JD,
        "Verified experience with Kafka streaming and PostgreSQL sharding."
      );
      expect(openingWithResume).toContain(MOCK_JD.title);
      expect(openingWithResume).toMatch(/background|experience/i);
    });
  });

  describe("Agent Output Zod Schema Validation", () => {
    it("validates a compliant structured agent turn response", () => {
      const validTurn = {
        acknowledgment: "Good explanation of database indexing.",
        follow_up_or_next_question:
          "How would you prevent distributed lock contention when two charges occur concurrently?",
        topic: "Concurrency & Locks",
        is_final: false,
        turn_evaluation: {
          score: 85,
          technical_accuracy: "strong",
          key_points_noted: ["Mentioned pessimistic locks"],
          missing_aspects: ["Did not quantify timeout bounds"],
          interviewer_notes: "Strong foundation",
        },
      };

      const result = agentTurnResponseSchema.safeParse(validTurn);
      expect(result.success).toBe(true);
    });

    it("rejects agent payloads missing evaluation or question", () => {
      const invalid = {
        acknowledgment: "Okay",
        is_final: false,
      };
      const result = agentTurnResponseSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe("Final Scorecard Schema & Evaluation", () => {
    it("validates a compliant final debrief report schema", () => {
      const validReport = {
        overall_score: 84,
        category_scores: {
          technical_accuracy: 86,
          system_architecture: 85,
          problem_solving: 82,
          communication_clarity: 80,
        },
        verdict: "Hire",
        strengths: ["Clear explanation of outbox pattern and consumer idempotency."],
        improvement_areas: ["Consider quantifying latency metrics with benchmarks."],
        executive_summary:
          "Candidate demonstrated solid engineering depth matching Principal Infrastructure expectations at Stripe.",
        recommended_practice_topics: ["Distributed Concurrency", "Kafka Partitions"],
      };

      const result = interviewReportGeneratedSchema.safeParse(validReport);
      expect(result.success).toBe(true);
    });
  });

  describe("processNextTurn State Engine Progression", () => {
    const mockSession: InterviewSessionRecord = {
      id: "session-test-1",
      user_id: "user-1",
      job_id: MOCK_JD.id,
      stage: "in_progress",
      interview_type: "system_design",
      target_duration_mins: 15,
      actual_duration_secs: 120,
      interview_plan: {
        title: "Principal Infrastructure System Design",
        persona: "Staff Architect at Stripe",
        total_turns: 2,
        target_duration_mins: 15,
        steps: [
          { step_number: 1, stage_name: "Warm-Up", focus_area: "Overview", target_competency: "Design" },
          { step_number: 2, stage_name: "Debrief", focus_area: "Wrap-up", target_competency: "Maturity" },
        ],
        difficulty: "hard",
      },
      created_at: new Date().toISOString(),
      completed_at: null,
      job_title: MOCK_JD.title,
      job_company: MOCK_JD.company,
    };

    it("evaluates candidate answer and progresses to next stage", async () => {
      const turns: InterviewTurnRecord[] = [
        {
          id: "t-1",
          session_id: mockSession.id,
          turn_number: 1,
          speaker: "agent",
          content: "How would you design a distributed ledger?",
          created_at: new Date().toISOString(),
        },
      ];

      const detailedAnswer =
        "I would structure the ledger as an append-only journal in PostgreSQL with immutable records. Each account balance is derived from running totals or cached materialized views. Concurrency control uses row-level locking (SELECT FOR UPDATE) bounded by short transaction timeouts, with outbox events published to Kafka.";

      const nextTurn = await processNextTurn(mockSession, turns, detailedAnswer, MOCK_JD);
      expect(nextTurn.acknowledgment.length).toBeGreaterThan(5);
      expect(nextTurn.follow_up_or_next_question.length).toBeGreaterThan(10);
      expect(nextTurn.turn_evaluation.score).toBeGreaterThan(60);
      expect(nextTurn.turn_evaluation.technical_accuracy).toBe("strong");
    });

    it("marks is_final: true when maximum session turns are reached", async () => {
      const fullTurns: InterviewTurnRecord[] = [
        { id: "t-1", session_id: mockSession.id, turn_number: 1, speaker: "agent", content: "Q1", created_at: "" },
        { id: "t-2", session_id: mockSession.id, turn_number: 2, speaker: "candidate", content: "A1", created_at: "" },
        { id: "t-3", session_id: mockSession.id, turn_number: 3, speaker: "agent", content: "Q2", created_at: "" },
      ];

      const finalTurn = await processNextTurn(mockSession, fullTurns, "Final answer on monitoring.", MOCK_JD);
      expect(finalTurn.is_final).toBe(true);
      expect(finalTurn.follow_up_or_next_question).toMatch(/conclude|scorecard|debrief/i);
    });

    it("synthesizes structured debrief report with competency scores upon completion", async () => {
      const candidateTurns: InterviewTurnRecord[] = [
        {
          id: "t-2",
          session_id: mockSession.id,
          turn_number: 2,
          speaker: "candidate",
          content: "Answer 1 with distributed architecture.",
          turn_evaluation: { score: 85, technical_accuracy: "strong" },
          created_at: "",
        },
        {
          id: "t-4",
          session_id: mockSession.id,
          turn_number: 4,
          speaker: "candidate",
          content: "Answer 2 with database sharding and locking.",
          turn_evaluation: { score: 90, technical_accuracy: "strong" },
          created_at: "",
        },
      ];

      const report = await synthesizeFinalReport(mockSession, candidateTurns, MOCK_JD);
      expect(report.overall_score).toBeGreaterThanOrEqual(70);
      expect(report.verdict).toBeDefined();
      expect(report.category_scores.technical_accuracy).toBeDefined();
      expect(report.category_scores.system_architecture).toBeDefined();
      expect(report.executive_summary).toContain("Training Notice");
    });
  });

  describe("Voice Readiness Provider Abstraction", () => {
    it("cleanly indicates live streaming voice is unconfigured for text MVP without mock audio", () => {
      const provider = new TextMvpVoiceProvider();
      expect(provider.isSupported()).toBe(false);
    });

    it("rejects startSession with actionable guidance to use text mode", async () => {
      const provider = new TextMvpVoiceProvider();
      await expect(
        provider.startSession({
          sessionId: "test",
          sampleRate: 16000,
          voicePersona: "Staff Architect",
        })
      ).rejects.toThrow(/Live voice streaming is not enabled/i);
    });
  });
});
