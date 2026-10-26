export type QuestionCategory = "dsa" | "core_cs" | "sql" | "role_specific";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type QuestionType = "coding" | "conceptual" | "mcq";
export type AttemptStatus = "passed" | "failed" | "partially_passed" | "submitted";

export interface TestCase {
  id: string;
  input: string;
  expected_output: string;
  explanation?: string;
}

export interface MCQOption {
  id: string; // e.g. "A", "B", "C", "D"
  text: string;
}

export interface PracticeQuestion {
  id: string;
  job_id: string | null;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  question_type: QuestionType;
  title: string;
  prompt: string;
  constraints: string[];
  examples: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;
  starter_code?: Record<string, string>; // e.g. { typescript: "...", python: "..." }
  test_cases: TestCase[];
  mcq_options?: MCQOption[];
  correct_answer?: string; // Option ID for MCQ, or key criteria for conceptual
  hints: string[];
  solution_explanation: string;
  tags: string[];
  created_at: string;
  is_ai_generated: boolean;
  source_label?: string; // "AI Calibrated for [Company]" vs "Deterministic Question Bank"
  // User attempt join state
  last_attempt?: {
    status: AttemptStatus;
    score: number;
    created_at: string;
  };
}

export interface AttemptFeedback {
  summary: string;
  score: number;
  strengths?: string[];
  areas_to_improve?: string[];
  key_concepts_covered?: string[];
  key_concepts_missed?: string[];
  execution_notice?: string;
  solution_explanation?: string;
}

export interface PracticeAttemptRecord {
  id: string;
  user_id: string;
  question_id: string;
  code_or_answer: string;
  status: AttemptStatus;
  score: number;
  ai_feedback: AttemptFeedback | null;
  created_at: string;
  question?: PracticeQuestion;
}

export interface PracticeFilter {
  category?: QuestionCategory | "all";
  difficulty?: QuestionDifficulty | "all";
  question_type?: QuestionType | "all";
  status?: "all" | "completed" | "unattempted";
  search?: string;
}

export interface CategoryPerformance {
  category: QuestionCategory;
  attempted: number;
  passed: number;
  avg_score: number;
}

export interface PracticeAnalytics {
  total_attempts: number;
  passed_count: number;
  average_score: number;
  category_breakdown: Record<QuestionCategory, CategoryPerformance>;
  recommended_weak_areas: Array<{
    category: QuestionCategory;
    topic: string;
    reason: string;
  }>;
}

export interface SubmitAttemptInput {
  question_id: string;
  code_or_answer: string;
  self_rating?: "passed" | "partially_passed" | "failed"; // For coding self-verification
}

export interface GenerateQuestionInput {
  job_id: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  question_type?: QuestionType;
}
