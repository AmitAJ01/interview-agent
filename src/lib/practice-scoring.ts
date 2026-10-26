import { PracticeQuestion, AttemptFeedback, AttemptStatus, SubmitAttemptInput } from "@/types/practice";

export interface EvaluationResult {
  status: AttemptStatus;
  score: number;
  feedback: AttemptFeedback;
}

/**
 * Evaluates an attempt safely according to the question type.
 * Never executes untrusted code on the application server.
 */
export function evaluatePracticeAttempt(
  question: PracticeQuestion,
  input: SubmitAttemptInput
): EvaluationResult {
  const { code_or_answer, self_rating } = input;
  const trimmed = (code_or_answer || "").trim();

  // 1. MCQ Evaluation (Objective)
  if (question.question_type === "mcq") {
    const selectedOption = trimmed.toUpperCase();
    const correctOption = (question.correct_answer || "").trim().toUpperCase();
    const isCorrect = selectedOption === correctOption;

    return {
      status: isCorrect ? "passed" : "failed",
      score: isCorrect ? 100 : 0,
      feedback: {
        summary: isCorrect
          ? `Correct! Option ${selectedOption} is the accurate solution.`
          : `Incorrect. You selected option ${selectedOption}, but the correct answer is option ${correctOption}.`,
        score: isCorrect ? 100 : 0,
        strengths: isCorrect ? ["Accurately identified core technical principle."] : [],
        areas_to_improve: !isCorrect
          ? [`Review why option ${correctOption} is correct in the explanation below.`]
          : [],
        solution_explanation: question.solution_explanation,
      },
    };
  }

  // 2. Coding Evaluation (Safe Self-Verification Mode)
  if (question.question_type === "coding") {
    let status: AttemptStatus = "submitted";
    let score = 80;

    if (self_rating === "passed") {
      status = "passed";
      score = 100;
    } else if (self_rating === "partially_passed") {
      status = "partially_passed";
      score = 65;
    } else if (self_rating === "failed") {
      status = "failed";
      score = 30;
    }

    return {
      status,
      score,
      feedback: {
        summary: `Code submission saved in Self-Verification mode.`,
        score,
        execution_notice:
          "For security, code execution is not run on the host application server. Please cross-examine your logic and edge cases against the reference solution and test cases below.",
        strengths: ["Implemented algorithm structure and handled syntax conventions."],
        areas_to_improve: [
          "Verify edge case constraints and complexity bounds against the reference solution.",
        ],
        solution_explanation: question.solution_explanation,
      },
    };
  }

  // 3. Conceptual Evaluation
  if (trimmed.length < 20) {
    return {
      status: "failed",
      score: 20,
      feedback: {
        summary: "Response is too brief to demonstrate full technical depth.",
        score: 20,
        areas_to_improve: [
          "Elaborate on architectural components, failure modes, and concrete trade-offs.",
        ],
        solution_explanation: question.solution_explanation,
      },
    };
  }

  // Evaluate concept coverage based on tags and key phrases in explanation
  const lower = trimmed.toLowerCase();
  const coveredConcepts: string[] = [];
  const missedConcepts: string[] = [];

  for (const tag of question.tags) {
    if (lower.includes(tag.toLowerCase())) {
      coveredConcepts.push(tag);
    } else {
      missedConcepts.push(tag);
    }
  }

  // Calculate score based on concept coverage and length
  const coverageRatio = question.tags.length > 0 ? coveredConcepts.length / question.tags.length : 1;
  const lengthBonus = Math.min(25, Math.floor(trimmed.length / 50));
  const rawScore = Math.round(50 + coverageRatio * 35 + lengthBonus);
  const score = Math.max(35, Math.min(98, rawScore));
  const status: AttemptStatus = score >= 70 ? "passed" : "partially_passed";

  return {
    status,
    score,
    feedback: {
      summary:
        status === "passed"
          ? "Solid conceptual explanation covering primary architectural trade-offs."
          : "Partially complete response; touches on key principles but leaves out some critical nuances.",
      score,
      key_concepts_covered: coveredConcepts.length > 0 ? coveredConcepts : undefined,
      key_concepts_missed: missedConcepts.length > 0 ? missedConcepts : undefined,
      solution_explanation: question.solution_explanation,
    },
  };
}
