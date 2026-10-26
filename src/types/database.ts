export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          target_role: string | null;
          years_of_experience: number | null;
          preferred_tech_stack: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          target_role?: string | null;
          years_of_experience?: number | null;
          preferred_tech_stack?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          target_role?: string | null;
          years_of_experience?: number | null;
          preferred_tech_stack?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      job_descriptions: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          company: string;
          location: string | null;
          employment_type: string | null;
          raw_text: string;
          parsed_skills: Json | null;
          requirements: Json | null;
          seniority_level: string | null;
          status: 'active' | 'archived';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          company: string;
          location?: string | null;
          employment_type?: string | null;
          raw_text: string;
          parsed_skills?: Json | null;
          requirements?: Json | null;
          seniority_level?: string | null;
          status?: 'active' | 'archived';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          company?: string;
          location?: string | null;
          employment_type?: string | null;
          raw_text?: string;
          parsed_skills?: Json | null;
          requirements?: Json | null;
          seniority_level?: string | null;
          status?: 'active' | 'archived';
          created_at?: string;
          updated_at?: string;
        };
      };
      resumes: {
        Row: {
          id: string;
          user_id: string;
          file_name: string;
          storage_path: string;
          file_size: number;
          parsed_text: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          file_name: string;
          storage_path: string;
          file_size?: number;
          parsed_text?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          file_name?: string;
          storage_path?: string;
          file_size?: number;
          parsed_text?: string | null;
          created_at?: string;
        };
      };
      resume_analyses: {
        Row: {
          id: string;
          user_id: string;
          resume_id: string;
          job_id: string;
          match_score: number;
          matching_skills: Json | null;
          missing_skills: Json | null;
          improvement_suggestions: Json | null;
          generated_questions: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          resume_id: string;
          job_id: string;
          match_score: number;
          matching_skills?: Json | null;
          missing_skills?: Json | null;
          improvement_suggestions?: Json | null;
          generated_questions?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          resume_id?: string;
          job_id?: string;
          match_score?: number;
          matching_skills?: Json | null;
          missing_skills?: Json | null;
          improvement_suggestions?: Json | null;
          generated_questions?: Json | null;
          created_at?: string;
        };
      };
      practice_questions: {
        Row: {
          id: string;
          job_id: string | null;
          category: 'dsa' | 'core_cs' | 'sql' | 'role_specific';
          difficulty: 'easy' | 'medium' | 'hard';
          title: string;
          prompt: string;
          test_cases: Json | null;
          solution_explanation: string | null;
          hints: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id?: string | null;
          category: 'dsa' | 'core_cs' | 'sql' | 'role_specific';
          difficulty: 'easy' | 'medium' | 'hard';
          title: string;
          prompt: string;
          test_cases?: Json | null;
          solution_explanation?: string | null;
          hints?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string | null;
          category?: 'dsa' | 'core_cs' | 'sql' | 'role_specific';
          difficulty?: 'easy' | 'medium' | 'hard';
          title?: string;
          prompt?: string;
          test_cases?: Json | null;
          solution_explanation?: string | null;
          hints?: Json | null;
          created_at?: string;
        };
      };
      practice_attempts: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          code_or_answer: string;
          status: 'passed' | 'failed' | 'partially_passed' | 'submitted';
          ai_feedback: Json | null;
          score: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          question_id: string;
          code_or_answer: string;
          status: 'passed' | 'failed' | 'partially_passed' | 'submitted';
          ai_feedback?: Json | null;
          score?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          question_id?: string;
          code_or_answer?: string;
          status?: 'passed' | 'failed' | 'partially_passed' | 'submitted';
          ai_feedback?: Json | null;
          score?: number;
          created_at?: string;
        };
      };
      interview_sessions: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          stage: 'planned' | 'in_progress' | 'completed' | 'cancelled';
          interview_type: 'behavioral' | 'technical' | 'system_design' | 'mixed';
          target_duration_mins: number;
          actual_duration_secs: number;
          interview_plan: Json | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          stage?: 'planned' | 'in_progress' | 'completed' | 'cancelled';
          interview_type?: 'behavioral' | 'technical' | 'system_design' | 'mixed';
          target_duration_mins?: number;
          actual_duration_secs?: number;
          interview_plan?: Json | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          stage?: 'planned' | 'in_progress' | 'completed' | 'cancelled';
          interview_type?: 'behavioral' | 'technical' | 'system_design' | 'mixed';
          target_duration_mins?: number;
          actual_duration_secs?: number;
          interview_plan?: Json | null;
          created_at?: string;
          completed_at?: string | null;
        };
      };
      interview_turns: {
        Row: {
          id: string;
          session_id: string;
          turn_number: number;
          speaker: 'agent' | 'candidate';
          content: string;
          turn_evaluation: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          turn_number: number;
          speaker: 'agent' | 'candidate';
          content: string;
          turn_evaluation?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          turn_number?: number;
          speaker?: 'agent' | 'candidate';
          content?: string;
          turn_evaluation?: Json | null;
          created_at?: string;
        };
      };
      interview_reports: {
        Row: {
          id: string;
          session_id: string;
          overall_score: number;
          category_scores: Json | null;
          strengths: Json | null;
          improvement_areas: Json | null;
          executive_summary: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          overall_score: number;
          category_scores?: Json | null;
          strengths?: Json | null;
          improvement_areas?: Json | null;
          executive_summary: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          overall_score?: number;
          category_scores?: Json | null;
          strengths?: Json | null;
          improvement_areas?: Json | null;
          executive_summary?: string;
          created_at?: string;
        };
      };
    };
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type JobDescription = Database['public']['Tables']['job_descriptions']['Row'];
export type Resume = Database['public']['Tables']['resumes']['Row'];
export type ResumeAnalysis = Database['public']['Tables']['resume_analyses']['Row'];
export type PracticeQuestion = Database['public']['Tables']['practice_questions']['Row'];
export type PracticeAttempt = Database['public']['Tables']['practice_attempts']['Row'];
export type InterviewSession = Database['public']['Tables']['interview_sessions']['Row'];
export type InterviewTurn = Database['public']['Tables']['interview_turns']['Row'];
export type InterviewReport = Database['public']['Tables']['interview_reports']['Row'];
