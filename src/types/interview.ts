export type InterviewStage = "planned" | "in_progress" | "completed" | "cancelled";

export type InterviewType = "mixed" | "technical" | "system_design" | "behavioral";

export type InterviewDifficulty = "easy" | "medium" | "hard";

export type InterviewSubstate =
  | "setup"
  | "awaiting_answer"
  | "evaluating"
  | "completed"
  | "cancelled";

export interface InterviewPlanStep {
  step_number: number;
  stage_name: string;
  focus_area: string;
  target_competency: string;
}

export interface InterviewPlan {
  title: string;
  persona: string;
  total_turns: number;
  target_duration_mins: number;
  steps: InterviewPlanStep[];
  resume_analysis_id?: string;
  difficulty: InterviewDifficulty;
}

export interface TurnEvaluation {
  score?: number; // 0 - 100
  technical_accuracy?: "strong" | "adequate" | "lacking_evidence" | "incorrect";
  key_points_noted?: string[];
  missing_aspects?: string[];
  interviewer_notes?: string;
}

export interface InterviewTurnRecord {
  id: string;
  session_id: string;
  turn_number: number;
  speaker: "agent" | "candidate";
  content: string;
  turn_evaluation?: TurnEvaluation | null;
  created_at: string;
}

export interface CategoryScoreItem {
  name: string;
  score: number; // 0 - 100
  notes: string;
}

export interface InterviewReportRecord {
  id: string;
  session_id: string;
  overall_score: number; // 0 - 100
  category_scores: {
    technical_accuracy: number;
    system_architecture: number;
    problem_solving: number;
    communication_clarity: number;
  };
  verdict: "Strong Hire" | "Hire" | "Leaning Hire" | "Needs Improvement";
  strengths: string[];
  improvement_areas: string[];
  executive_summary: string;
  recommended_practice_topics: string[];
  created_at: string;
}

export interface InterviewSessionRecord {
  id: string;
  user_id: string;
  job_id: string;
  stage: InterviewStage;
  interview_type: InterviewType;
  target_duration_mins: number;
  actual_duration_secs: number;
  interview_plan: InterviewPlan;
  created_at: string;
  completed_at: string | null;
  job_title?: string;
  job_company?: string;
  report?: InterviewReportRecord | null;
  turns?: InterviewTurnRecord[];
}

export interface CreateInterviewSessionInput {
  job_id: string;
  interview_type: InterviewType;
  target_duration_mins: number;
  difficulty: InterviewDifficulty;
  resume_analysis_id?: string;
}

export interface SubmitTurnInput {
  session_id: string;
  turn_number: number;
  candidate_answer: string;
}

export interface AgentTurnResponse {
  acknowledgment: string;
  follow_up_or_next_question: string;
  topic: string;
  is_final: boolean;
  turn_evaluation: TurnEvaluation;
}
