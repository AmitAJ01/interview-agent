import { z } from "zod";
import { JobDescription } from "@/types/database";
import { RoleProfile } from "@/types/role-profile";
import {
  PracticeQuestion,
  GenerateQuestionInput,
  QuestionCategory,
  QuestionDifficulty,
  QuestionType,
} from "@/types/practice";
import { DETERMINISTIC_QUESTION_BANK } from "@/lib/practice-bank";
import { isGeminiConfigured } from "@/lib/env";

export const practiceQuestionGeneratedSchema = z.object({
  title: z.string().min(5),
  prompt: z.string().min(20),
  constraints: z.array(z.string()).default([]),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional(),
      })
    )
    .default([]),
  starter_code: z.record(z.string(), z.string()).optional(),
  test_cases: z
    .array(
      z.object({
        id: z.string(),
        input: z.string(),
        expected_output: z.string(),
        explanation: z.string().optional(),
      })
    )
    .default([]),
  mcq_options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
      })
    )
    .optional(),
  correct_answer: z.string().optional(),
  hints: z.array(z.string()).default([]),
  solution_explanation: z.string().min(20),
  tags: z.array(z.string()).default([]),
});

export type PracticeQuestionGenerated = z.infer<typeof practiceQuestionGeneratedSchema>;

/**
 * Generates an interview problem calibrated to the target Job Description.
 * If Gemini is not configured, rate-limited, or returns invalid data,
 * gracefully falls back to the deterministic question bank with clear labelling.
 */
export async function generatePracticeQuestion(
  jd: JobDescription,
  input: GenerateQuestionInput
): Promise<PracticeQuestion> {
  const { category, difficulty, question_type = "coding" } = input;

  if (!isGeminiConfigured()) {
    return getFallbackFromBank(jd, category, difficulty, question_type);
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY!;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    // Extract skills and profile details
    let skillsList: string[] = [];
    if (
      jd.requirements &&
      typeof jd.requirements === "object" &&
      !Array.isArray(jd.requirements) &&
      "required_skills" in (jd.requirements as Record<string, unknown>)
    ) {
      const rp = jd.requirements as unknown as RoleProfile;
      skillsList = [...(rp.required_skills || []), ...(rp.preferred_skills || [])];
    } else if (Array.isArray(jd.parsed_skills)) {
      skillsList = jd.parsed_skills.map(String);
    }

    const prompt = `You are a Principal Software Engineer and Technical Interviewer at a top tier tech company.
Generate a realistic, high-quality technical interview problem calibrated specifically for this target job.

TARGET ROLE:
Title: ${jd.title}
Company: ${jd.company}
Experience Level: ${jd.seniority_level || "Mid-Senior"}
Target Skills / Tech Stack: ${skillsList.join(", ") || "Full Stack Engineering"}

REQUIRED PARAMETERS:
- Category: ${category} (dsa, core_cs, sql, or role_specific)
- Difficulty: ${difficulty} (easy, medium, or hard)
- Question Type: ${question_type} (coding, conceptual, or mcq)

REQUIREMENTS:
1. Ground the problem in systems, tools, and technical patterns expected for this specific role at ${jd.company}.
2. For coding questions, provide starter_code in TypeScript and Python, along with 2-3 sample test cases.
3. For mcq questions, provide 4 distinct options (A, B, C, D) and specify the correct_answer.
4. For conceptual questions, provide a realistic scenario prompt, constraints, progressive hints, and an in-depth solution explanation.
5. Provide 2 progressive hints and an in-depth solution explanation detailing time/space trade-offs or architectural considerations.

Output strict JSON adhering to this schema:
{
  "title": string,
  "prompt": string,
  "constraints": string[],
  "examples": [{"input": string, "output": string, "explanation": string}],
  "starter_code": {"typescript": string, "python": string},
  "test_cases": [{"id": string, "input": string, "expected_output": string, "explanation": string}],
  "mcq_options": [{"id": "A"|"B"|"C"|"D", "text": string}],
  "correct_answer": string,
  "hints": string[],
  "solution_explanation": string,
  "tags": string[]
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
      console.warn(`Gemini API returned status ${response.status}. Using deterministic bank fallback.`);
      return getFallbackFromBank(jd, category, difficulty, question_type, `AI service unavailable (status ${response.status}). Loaded from deterministic bank.`);
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      return getFallbackFromBank(jd, category, difficulty, question_type, "Empty response from AI. Loaded from deterministic bank.");
    }

    const parsedJson = JSON.parse(candidateText);
    const validated = practiceQuestionGeneratedSchema.safeParse(parsedJson);

    if (!validated.success) {
      console.warn("Generated question failed Zod schema validation:", validated.error.format());
      return getFallbackFromBank(jd, category, difficulty, question_type, "AI format mismatch. Loaded from deterministic bank.");
    }

    const data = validated.data;
    const generatedQuestion: PracticeQuestion = {
      id: `ai-q-${Date.now()}`,
      job_id: jd.id,
      category,
      difficulty,
      question_type,
      title: data.title,
      prompt: data.prompt,
      constraints: data.constraints || [],
      examples: data.examples || [],
      starter_code: data.starter_code,
      test_cases: data.test_cases || [],
      mcq_options: data.mcq_options,
      correct_answer: data.correct_answer,
      hints: data.hints || [],
      solution_explanation: data.solution_explanation,
      tags: data.tags || [category, jd.title],
      created_at: new Date().toISOString(),
      is_ai_generated: true,
      source_label: `AI Calibrated for ${jd.title} at ${jd.company}`,
    };

    return generatedQuestion;
  } catch (err: unknown) {
    console.warn("Exception during question generation:", err);
    return getFallbackFromBank(jd, category, difficulty, question_type, "Network/API error encountered. Loaded from deterministic bank.");
  }
}

/**
 * Retrieves a matching question from the deterministic bank, tailored with JD context.
 * Clearly marked as deterministic to adhere strictly to transparency guidelines.
 */
function getFallbackFromBank(
  jd: JobDescription,
  category: QuestionCategory,
  difficulty: QuestionDifficulty,
  questionType: QuestionType,
  notice?: string
): PracticeQuestion {
  // Find closest matching question in deterministic bank
  let match = DETERMINISTIC_QUESTION_BANK.find(
    (q) => q.category === category && q.difficulty === difficulty && q.question_type === questionType
  );

  if (!match) {
    match = DETERMINISTIC_QUESTION_BANK.find(
      (q) => q.category === category && q.question_type === questionType
    );
  }

  if (!match) {
    match = DETERMINISTIC_QUESTION_BANK.find((q) => q.category === category);
  }

  if (!match) {
    match = DETERMINISTIC_QUESTION_BANK[0];
  }

  return {
    ...match,
    id: `bank-${match.id}-${Date.now()}`,
    job_id: jd.id,
    is_ai_generated: false,
    source_label: notice || "Deterministic Question Bank ($0 Free-Tier Mode)",
  };
}
