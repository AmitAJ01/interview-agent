export type InterviewStage = "planned" | "in_progress" | "completed" | "cancelled";

export type InterviewType = "mixed" | "technical" | "system_design" | "behavioral";

export type InterviewDifficulty = "easy" | "medium" | "hard";

export type InterviewerPersona = "realistic_sde" | "friendly_mentor" | "strict_senior";

export type AgentAction =
  | "probe_deeper"
  | "ask_counterexample"
  | "request_complexity"
  | "request_tradeoff"
  | "clarify_ambiguity"
  | "give_hint"
  | "move_to_next_topic"
  | "finish_interview";

export interface ToolExecutionRecord {
  tool_name:
    | "retrieveTechnicalEvidence"
    | "retrieveResumeEvidence"
    | "retrieveJDRequirements"
    | "evaluateCandidateAnswer"
    | "getInterviewState"
    | "selectNextAction";
  input: Record<string, unknown>;
  output_summary: string;
  execution_time_ms: number;
}

export interface GroundedCitationInfo {
  source_title: string;
  quote_snippet: string;
  canonical_url?: string;
  similarity_score?: number;
}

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
  interviewer_persona?: InterviewerPersona;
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
  // Phase 8 Agentic extensions
  agent_action?: AgentAction;
  action_selected?: AgentAction;
  action_rationale?: string;
  tools_executed?: ToolExecutionRecord[];
  grounded_citations?: GroundedCitationInfo[];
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
  interviewer_persona?: InterviewerPersona;
  evaluation_notes?: string;
  created_at: string;
}

export interface InterviewSessionRecord {
  id: string;
  user_id: string;
  job_id: string;
  stage: InterviewStage;
  interview_type: InterviewType;
  interviewer_persona?: InterviewerPersona;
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
  interviewer_persona?: InterviewerPersona;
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
  action?: AgentAction;
  tools_executed?: ToolExecutionRecord[];
}
