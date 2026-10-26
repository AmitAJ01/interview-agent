export interface MatchingSkill {
  skill: string;
  evidence_quote: string;
  relevance: "core" | "supporting";
}

export interface MissingRequirement {
  skill: string;
  importance: "must_have" | "nice_to_have";
  note: string; // Explains that evidence is missing from resume without claiming candidate lacks ability
}

export interface ProjectRelevance {
  project_or_role: string;
  alignment_rating: "high" | "moderate" | "low";
  strengths: string;
  recommendations: string;
}

export interface TruthfulBulletImprovement {
  original_bullet: string;
  truthful_revision: string;
  impact_explanation: string;
}

export interface GeneratedInterviewQuestion {
  question: string;
  rationale: string;
  topic: string;
  difficulty: "medium" | "hard";
}

export interface ResumeAnalysisReport {
  match_score: number; // 0 to 100
  summary: string;
  matching_skills: MatchingSkill[];
  missing_skills: MissingRequirement[];
  project_relevance: ProjectRelevance[];
  improvement_suggestions: TruthfulBulletImprovement[];
  generated_questions: GeneratedInterviewQuestion[];
  is_ai_generated: boolean;
  engine_notice?: string;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  file_size: number;
  parsed_text: string | null;
  created_at: string;
}

export interface StoredAnalysisItem {
  id: string;
  user_id: string;
  resume_id: string;
  job_id: string;
  match_score: number;
  matching_skills: MatchingSkill[];
  missing_skills: MissingRequirement[];
  improvement_suggestions: TruthfulBulletImprovement[];
  generated_questions: GeneratedInterviewQuestion[];
  created_at: string;
  // Joined fields
  job_title?: string;
  job_company?: string;
  resume_file_name?: string;
  resume_file_size?: number;
}
