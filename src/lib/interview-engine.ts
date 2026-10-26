import { z } from "zod";
import { JobDescription } from "@/types/database";
import {
  InterviewPlan,
  InterviewType,
  CreateInterviewSessionInput,
  InterviewSessionRecord,
  InterviewTurnRecord,
  AgentTurnResponse,
} from "@/types/interview";
import { isGeminiConfigured } from "@/lib/env";

export const agentTurnResponseSchema = z.object({
  acknowledgment: z.string().min(5),
  follow_up_or_next_question: z.string().min(15),
  topic: z.string().min(3),
  is_final: z.boolean(),
  turn_evaluation: z.object({
    score: z.number().int().min(0).max(100),
    technical_accuracy: z.enum(["strong", "adequate", "lacking_evidence", "incorrect"]),
    key_points_noted: z.array(z.string()).default([]),
    missing_aspects: z.array(z.string()).default([]),
    interviewer_notes: z.string().default(""),
  }),
});

/**
 * Builds a structured interview plan before the session starts.
 */
export function buildInterviewPlan(
  jd: JobDescription,
  input: CreateInterviewSessionInput,
  resumeTitle?: string
): InterviewPlan {
  const { interview_type, target_duration_mins, difficulty, resume_analysis_id } = input;

  let total_turns = 5;
  if (target_duration_mins <= 15) {
    total_turns = 3;
  } else if (target_duration_mins >= 45) {
    total_turns = 7;
  }

  const personaMap: Record<InterviewType, string> = {
    mixed: `Principal Technical Interviewer at ${jd.company}`,
    technical: `Staff Core Infrastructure Engineer at ${jd.company}`,
    system_design: `Distributed Systems Architect at ${jd.company}`,
    behavioral: `Director of Engineering at ${jd.company}`,
  };

  const steps = [
    {
      step_number: 1,
      stage_name: "Warm-Up & Technical Grounding",
      focus_area: "High-level overview of core technologies and system ownership",
      target_competency: "Technical Foundations",
    },
    {
      step_number: 2,
      stage_name: "Architecture & Data Flow Deep Dive",
      focus_area: "Database schema design, indexing, and transactional boundaries",
      target_competency: "System Design & Storage",
    },
    {
      step_number: 3,
      stage_name: "Concurrency, Scalability & Locking",
      focus_area: "Contention handling, idempotency, and throughput optimization",
      target_competency: "Distributed Systems & Reliability",
    },
    {
      step_number: 4,
      stage_name: "Failure Modes & Edge Cases",
      focus_area: "Partition tolerance, fallback cascades, and observability",
      target_competency: "Production Engineering",
    },
    {
      step_number: 5,
      stage_name: "Operational Readiness & Observability",
      focus_area: "SLIs, SLOs, distributed tracing, and disaster recovery",
      target_competency: "Site Reliability & Operations",
    },
    {
      step_number: 6,
      stage_name: "Security, Governance & Cost Optimization",
      focus_area: "Authentication, authorization boundaries, and compute/storage economics",
      target_competency: "Cloud Security & Economics",
    },
    {
      step_number: 7,
      stage_name: "Debrief & Wrap-Up",
      focus_area: "Reflection on architectural trade-offs and candidate questions",
      target_competency: "Engineering Maturity",
    },
  ];

  return {
    title: resumeTitle
      ? `${jd.title} Round (${resumeTitle})`
      : `${jd.title} ${interview_type.toUpperCase().replace("_", " ")} Round`,
    persona: personaMap[interview_type] || `Senior Engineer at ${jd.company}`,
    total_turns,
    target_duration_mins,
    steps: steps.slice(0, total_turns),
    resume_analysis_id,
    difficulty,
  };
}

/**
 * Generates the opening interview question grounded in the JD and resume.
 */
export function generateOpeningQuestion(
  plan: InterviewPlan,
  jd: JobDescription,
  resumeContext?: string
): string {
  if (resumeContext || plan.resume_analysis_id) {
    return `Hello! Welcome to your technical interview for the ${jd.title} role at ${jd.company}. I'm your interviewer today. I reviewed your background and noticed your experience in distributed applications. To start, could you walk me through the most technically challenging backend service or architecture you designed, highlighting your specific ownership and technology choices?`;
  }

  if (plan.steps.length > 0) {
    return `Hello! Welcome to your technical interview for the ${jd.title} position at ${jd.company}. We have ${plan.target_duration_mins} minutes today to dive into practical engineering trade-offs. To begin, could you walk me through how you design high-availability backend services when dealing with concurrent requests and persistent database state?`;
  }

  return `Welcome to your interview for ${jd.title} at ${jd.company}. Could you give an overview of your primary technical stack and a challenging engineering trade-off you recently made?`;
}

/**
 * Evaluates candidate turn and synthesizes next question using Gemini AI or local fallback.
 */
export async function processNextTurn(
  session: InterviewSessionRecord,
  previousTurns: InterviewTurnRecord[],
  candidateAnswer: string,
  jd: JobDescription,
  resumeEvidence?: string
): Promise<AgentTurnResponse> {
  const currentTurnNumber = previousTurns.length + 1; // Current candidate turn
  const totalTurns = session.interview_plan.total_turns;
  const isFinalTurn = currentTurnNumber >= totalTurns * 2;

  // Sanitize candidate answer
  const sanitizedAnswer = candidateAnswer.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").slice(0, 4000);

  if (!isGeminiConfigured()) {
    return generateDeterministicTurnResponse(
      session,
      previousTurns,
      sanitizedAnswer,
      jd,
      isFinalTurn
    );
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY!;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    // Format transcript history
    const transcriptHistory = previousTurns
      .map((t) => `${t.speaker === "agent" ? "Interviewer" : "Candidate"}: ${t.content}`)
      .join("\n\n");

    const prompt = `You are an elite Staff Technical Interviewer evaluating a candidate for ${jd.title} at ${jd.company}.
Conducting round: ${session.interview_plan.title}.
Duration: ${session.target_duration_mins} mins. Difficulty: ${session.interview_plan.difficulty}.

JOB REQUIREMENTS:
${jd.raw_text.slice(0, 4000)}

${resumeEvidence ? `CANDIDATE RESUME HIGHLIGHTS:\n${resumeEvidence.slice(0, 1500)}` : ""}

INTERVIEW TRANSCRIPT SO FAR:
${transcriptHistory}

LATEST CANDIDATE ANSWER:
"${sanitizedAnswer}"

INSTRUCTIONS:
1. Objectively evaluate the candidate's latest response for technical accuracy, reasoning depth, and completeness.
2. Provide a natural, concise acknowledgment (1-2 sentences) commenting on a specific point they made.
3. If this is not the final turn, ask a targeted follow-up question or advance to the next topic in the interview agenda. If the candidate was vague or hand-wavy, drill down into concrete mechanisms (locks, data structures, failure modes).
4. If this is the final turn (is_final: true), provide a brief closing wrap-up thanking them.
5. Strict Anti-Hallucination: Distinguish between incorrect statements and answers that simply lack detailed evidence. Never invent experience for the candidate.

Output strict JSON adhering to this schema:
{
  "acknowledgment": string,
  "follow_up_or_next_question": string,
  "topic": string,
  "is_final": boolean,
  "turn_evaluation": {
    "score": number (0 to 100),
    "technical_accuracy": "strong" | "adequate" | "lacking_evidence" | "incorrect",
    "key_points_noted": string[],
    "missing_aspects": string[],
    "interviewer_notes": string
  }
}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
    });

    if (!response.ok) {
      console.warn(`Gemini returned status ${response.status}. Using deterministic turn engine.`);
      return generateDeterministicTurnResponse(
        session,
        previousTurns,
        sanitizedAnswer,
        jd,
        isFinalTurn
      );
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      return generateDeterministicTurnResponse(
        session,
        previousTurns,
        sanitizedAnswer,
        jd,
        isFinalTurn
      );
    }

    const parsedJson = JSON.parse(candidateText);
    const validated = agentTurnResponseSchema.safeParse(parsedJson);

    if (!validated.success) {
      console.warn("Agent output failed schema validation:", validated.error.format());
      return generateDeterministicTurnResponse(
        session,
        previousTurns,
        sanitizedAnswer,
        jd,
        isFinalTurn
      );
    }

    return {
      ...validated.data,
      is_final: isFinalTurn || validated.data.is_final,
    };
  } catch (err: unknown) {
    console.warn("Exception during turn generation:", err);
    return generateDeterministicTurnResponse(
      session,
      previousTurns,
      sanitizedAnswer,
      jd,
      isFinalTurn
    );
  }
}

/**
 * Deterministic turn generator for $0 cost, offline testing, and quota resilience.
 */
function generateDeterministicTurnResponse(
  session: InterviewSessionRecord,
  previousTurns: InterviewTurnRecord[],
  candidateAnswer: string,
  jd: JobDescription,
  isFinalTurn: boolean
): AgentTurnResponse {
  const answerLength = candidateAnswer.trim().length;
  const isDetailed = answerLength > 120;

  const score = isDetailed ? Math.min(92, Math.max(65, Math.floor(answerLength / 4) + 50)) : 45;

  const accuracy: AgentTurnResponse["turn_evaluation"]["technical_accuracy"] = isDetailed
    ? score >= 80
      ? "strong"
      : "adequate"
    : "lacking_evidence";

  if (isFinalTurn) {
    return {
      acknowledgment:
        "Thank you for sharing your architectural perspective and working through these design scenarios with me.",
      follow_up_or_next_question:
        "That concludes our technical interview session today. I have compiled your responses into a comprehensive performance scorecard. You can review the debrief report now.",
      topic: "Interview Wrap-Up",
      is_final: true,
      turn_evaluation: {
        score,
        technical_accuracy: accuracy,
        key_points_noted: isDetailed
          ? ["Articulated component relationships and design rationale."]
          : ["Offered basic high-level overview."],
        missing_aspects: isDetailed
          ? ["Could elaborate further on quantitative bounds and failover metrics."]
          : ["Lacks concrete implementation details and edge case considerations."],
        interviewer_notes: "Evaluated using deterministic rubric ($0 free-tier mode).",
      },
    };
  }

  // Next planned topic questions based on turn count
  const turnIndex = Math.floor(previousTurns.length / 2);
  const plannedQuestions = [
    `That's a solid start. Building on that, how would you design the storage layer and indexing strategy to maintain low read latency during high concurrent write bursts?`,
    `Good point on the storage layer. Now consider concurrency: how would you prevent race conditions or double-charging if two identical requests arrive simultaneously?`,
    `Let's explore resilience and failure modes. If an external service dependency suffers a network partition, how does your system protect itself from thread exhaustion and cascade failure?`,
    `Understood. Finally, what monitoring metrics and health probes would you instrument to detect subtle anomalies before they degrade customer SLA?`,
  ];

  const nextQ = plannedQuestions[turnIndex % plannedQuestions.length];

  return {
    acknowledgment: isDetailed
      ? "Good explanation of the architectural considerations and component boundaries."
      : "Understood. Let's dig deeper into the concrete implementation details.",
    follow_up_or_next_question: nextQ,
    topic: `Stage ${turnIndex + 1}: ${session.interview_plan.title}`,
    is_final: false,
    turn_evaluation: {
      score,
      technical_accuracy: accuracy,
      key_points_noted: isDetailed
        ? ["Demonstrated sound architectural intuition and active problem solving."]
        : ["Touched upon foundational concepts."],
      missing_aspects: isDetailed
        ? ["Could quantify trade-offs with latency numbers."]
        : ["Needs more technical specificity and failure mode analysis."],
      interviewer_notes: "Processed via local deterministic state engine.",
    },
  };
}
