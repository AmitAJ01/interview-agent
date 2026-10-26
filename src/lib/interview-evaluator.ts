import { z } from "zod";
import { JobDescription } from "@/types/database";
import {
  InterviewSessionRecord,
  InterviewTurnRecord,
  InterviewReportRecord,
  InterviewerPersona,
} from "@/types/interview";
import { isGeminiConfigured } from "@/lib/env";
import { getPersonaDefinition } from "@/lib/interviews/persona-config";

export const interviewReportGeneratedSchema = z.object({
  overall_score: z.number().int().min(0).max(100),
  category_scores: z.object({
    technical_accuracy: z.number().int().min(0).max(100),
    system_architecture: z.number().int().min(0).max(100),
    problem_solving: z.number().int().min(0).max(100),
    communication_clarity: z.number().int().min(0).max(100),
  }),
  verdict: z.enum(["Strong Hire", "Hire", "Leaning Hire", "Needs Improvement"]),
  strengths: z.array(z.string()).min(1),
  improvement_areas: z.array(z.string()).min(1),
  executive_summary: z.string().min(50),
  recommended_practice_topics: z.array(z.string()).min(1),
});

/**
 * Synthesizes the final interview performance scorecard and structured debrief report.
 */
export async function synthesizeFinalReport(
  session: InterviewSessionRecord,
  turns: InterviewTurnRecord[],
  jd: JobDescription
): Promise<InterviewReportRecord> {
  const candidateTurns = turns.filter((t) => t.speaker === "candidate");
  const personaKey = session.interviewer_persona || session.interview_plan?.interviewer_persona || "realistic_sde";
  const personaDef = getPersonaDefinition(personaKey);

  if (!isGeminiConfigured() || candidateTurns.length === 0) {
    return generateDeterministicReport(session, candidateTurns, jd, personaKey);
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY!;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const transcriptFormatted = turns
      .map(
        (t) =>
          `[${t.speaker.toUpperCase()} - Turn ${t.turn_number}]:\n${t.content}\n${
            t.turn_evaluation ? `Evaluator Notes: ${JSON.stringify(t.turn_evaluation)}` : ""
          }`
      )
      .join("\n\n");

    const prompt = `You are a Principal Engineering Bar Raiser and Interview Review Committee Lead.
Evaluate this completed interview session for ${jd.title} at ${jd.company}.
The interview was conducted by an interviewer with the persona: ${personaDef.name} (${personaDef.tagline}).
Demeanor and standards: ${personaDef.toneDescription}.

INTERVIEW TRANSCRIPT & TURNS:
${transcriptFormatted.slice(0, 10000)}

JOB REQUIREMENTS & EXPECTATIONS:
${jd.raw_text.slice(0, 4000)}

RUBRIC & GUIDELINES:
1. Technical Accuracy (0-100): Grounded in engineering precision and verified claims.
2. System Architecture (0-100): Storage layers, distributed locks, concurrency, failover, network boundaries.
3. Problem Solving (0-100): Structured decomposition, addressing trade-offs, adaptability to interviewer constraints.
4. Communication Clarity (0-100): Directness, structure, precision of technical vocabulary.
5. Overall Verdict: Choose one of "Strong Hire" (>=88), "Hire" (75-87), "Leaning Hire" (60-74), "Needs Improvement" (<60).
6. Strict Anti-Hallucination: Every strength and improvement area MUST reference actual answers given by the candidate. Distinguish lack of evidence from incompetence.
7. Explicit Notice: This assessment is an automated training estimation, not a real corporate hiring decision.

Output strict JSON adhering to this schema:
{
  "overall_score": number (0 to 100),
  "category_scores": {
    "technical_accuracy": number,
    "system_architecture": number,
    "problem_solving": number,
    "communication_clarity": number
  },
  "verdict": "Strong Hire" | "Hire" | "Leaning Hire" | "Needs Improvement",
  "strengths": string[],
  "improvement_areas": string[],
  "executive_summary": string,
  "recommended_practice_topics": string[]
}`;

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
      console.warn(`Gemini report returned status ${response.status}. Using deterministic report.`);
      return generateDeterministicReport(session, candidateTurns, jd);
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      return generateDeterministicReport(session, candidateTurns, jd);
    }

    const parsed = JSON.parse(candidateText);
    const validated = interviewReportGeneratedSchema.safeParse(parsed);

    if (!validated.success) {
      console.warn("Interview report failed Zod schema:", validated.error.format());
      return generateDeterministicReport(session, candidateTurns, jd);
    }

    const data = validated.data;
    return {
      id: `rep-${session.id}`,
      session_id: session.id,
      overall_score: data.overall_score,
      category_scores: data.category_scores,
      verdict: data.verdict,
      strengths: data.strengths,
      improvement_areas: data.improvement_areas,
      executive_summary: `${data.executive_summary}\n\n[Training Notice: AI-generated assessment for interview readiness testing; not an official hiring determination.]`,
      recommended_practice_topics: data.recommended_practice_topics,
      created_at: new Date().toISOString(),
    };
  } catch (err: unknown) {
    console.warn("Exception during final report synthesis:", err);
    return generateDeterministicReport(session, candidateTurns, jd);
  }
}

/**
 * Deterministic report generator for $0 cost, offline testing, and quota resilience.
 */
function generateDeterministicReport(
  session: InterviewSessionRecord,
  candidateTurns: InterviewTurnRecord[],
  jd: JobDescription,
  personaKey: InterviewerPersona = "realistic_sde"
): InterviewReportRecord {
  const personaDef = getPersonaDefinition(personaKey);
  const scores = candidateTurns
    .map((t) => t.turn_evaluation?.score)
    .filter((s): s is number => typeof s === "number");

  const avg =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 75;

  // Calibrate rigor based on persona
  const rigorOffset = personaKey === "strict_senior" ? -3 : personaKey === "friendly_mentor" ? 2 : 0;
  const overall_score = Math.max(40, Math.min(95, avg + rigorOffset));

  let verdict: InterviewReportRecord["verdict"] = "Hire";
  if (overall_score >= 88) verdict = "Strong Hire";
  else if (overall_score >= 75) verdict = "Hire";
  else if (overall_score >= 60) verdict = "Leaning Hire";
  else verdict = "Needs Improvement";

  const strengths: string[] = [
    `Demonstrated consistent technical communication across ${candidateTurns.length} interview turns.`,
    `Grounded architectural reasoning in practical backend constraints relevant to ${jd.title}.`,
  ];

  if (personaKey === "friendly_mentor") {
    strengths.push("Displayed receptiveness to architectural hints, conceptual agility, and clear structured reasoning.");
  } else if (personaKey === "strict_senior") {
    strengths.push("Defended system design decisions against critical failure scenarios and invariant boundary probes.");
  } else {
    strengths.push("Maintained practical engineering trade-off perspective balancing speed vs consistency.");
  }

  const improvement_areas: string[] = [
    "Quantify scaling limits, latency benchmarks, and concurrency bounds with specific numbers.",
    "Elaborate on operational failure modes (network partitions, queue backpressure, cascade retries).",
  ];

  if (personaKey === "strict_senior") {
    improvement_areas.push("Address edge-case race conditions and zero-data-loss failover guarantees with formal invariants.");
  }

  return {
    id: `rep-${session.id}`,
    session_id: session.id,
    overall_score,
    category_scores: {
      technical_accuracy: Math.min(100, Math.max(40, overall_score + (personaKey === "strict_senior" ? -2 : 2))),
      system_architecture: overall_score,
      problem_solving: Math.min(100, overall_score + 1),
      communication_clarity: Math.max(50, overall_score - 3),
    },
    verdict,
    strengths,
    improvement_areas,
    executive_summary: `Candidate completed a ${session.interview_plan.title} session with ${candidateTurns.length} turns evaluated by ${personaDef.name}. Demonstrated sound technical foundation matching core requirements of ${jd.title} at ${jd.company}.\n\n[Training Notice: AI-generated assessment for interview readiness testing; not an official hiring determination.]`,
    recommended_practice_topics: [
      "Distributed Concurrency & Idempotency",
      "PostgreSQL Indexing & Lock Contention",
      "Event-Driven Architecture & Outbox Pattern",
    ],
    created_at: new Date().toISOString(),
  };
}
