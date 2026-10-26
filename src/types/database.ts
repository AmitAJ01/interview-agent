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
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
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
          status: "active" | "archived";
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
          status?: "active" | "archived";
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
          status?: "active" | "archived";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_descriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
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
        Relationships: [
          {
            foreignKeyName: "resumes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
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
        Relationships: [
          {
            foreignKeyName: "resume_analyses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resume_analyses_resume_id_fkey";
            columns: ["resume_id"];
            isOneToOne: false;
            referencedRelation: "resumes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resume_analyses_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "job_descriptions";
            referencedColumns: ["id"];
          }
        ];
      };
      practice_questions: {
        Row: {
          id: string;
          job_id: string | null;
          category: "dsa" | "core_cs" | "sql" | "role_specific";
          difficulty: "easy" | "medium" | "hard";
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
          category: "dsa" | "core_cs" | "sql" | "role_specific";
          difficulty: "easy" | "medium" | "hard";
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
          category?: "dsa" | "core_cs" | "sql" | "role_specific";
          difficulty?: "easy" | "medium" | "hard";
          title?: string;
          prompt?: string;
          test_cases?: Json | null;
          solution_explanation?: string | null;
          hints?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "practice_questions_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "job_descriptions";
            referencedColumns: ["id"];
          }
        ];
      };
      practice_attempts: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          code_or_answer: string;
          status: "passed" | "failed" | "partially_passed" | "submitted";
          ai_feedback: Json | null;
          score: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          question_id: string;
          code_or_answer: string;
          status: "passed" | "failed" | "partially_passed" | "submitted";
          ai_feedback?: Json | null;
          score?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          question_id?: string;
          code_or_answer?: string;
          status?: "passed" | "failed" | "partially_passed" | "submitted";
          ai_feedback?: Json | null;
          score?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "practice_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "practice_attempts_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "practice_questions";
            referencedColumns: ["id"];
          }
        ];
      };
      interview_sessions: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          stage: "planned" | "in_progress" | "completed" | "cancelled";
          interview_type: "behavioral" | "technical" | "system_design" | "mixed";
          interviewer_persona: "realistic_sde" | "friendly_mentor" | "strict_senior" | null;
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
          stage?: "planned" | "in_progress" | "completed" | "cancelled";
          interview_type?: "behavioral" | "technical" | "system_design" | "mixed";
          interviewer_persona?: "realistic_sde" | "friendly_mentor" | "strict_senior" | null;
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
          stage?: "planned" | "in_progress" | "completed" | "cancelled";
          interview_type?: "behavioral" | "technical" | "system_design" | "mixed";
          interviewer_persona?: "realistic_sde" | "friendly_mentor" | "strict_senior" | null;
          target_duration_mins?: number;
          actual_duration_secs?: number;
          interview_plan?: Json | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "interview_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "interview_sessions_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "job_descriptions";
            referencedColumns: ["id"];
          }
        ];
      };
      interview_turns: {
        Row: {
          id: string;
          session_id: string;
          turn_number: number;
          speaker: "agent" | "candidate";
          content: string;
          turn_evaluation: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          turn_number: number;
          speaker: "agent" | "candidate";
          content: string;
          turn_evaluation?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          turn_number?: number;
          speaker?: "agent" | "candidate";
          content?: string;
          turn_evaluation?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interview_turns_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "interview_sessions";
            referencedColumns: ["id"];
          }
        ];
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
        Relationships: [
          {
            foreignKeyName: "interview_reports_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: true;
            referencedRelation: "interview_sessions";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type JobDescription = Database["public"]["Tables"]["job_descriptions"]["Row"];
export type Resume = Database["public"]["Tables"]["resumes"]["Row"];
export type ResumeAnalysis = Database["public"]["Tables"]["resume_analyses"]["Row"];
export type PracticeQuestion = Database["public"]["Tables"]["practice_questions"]["Row"];
export type PracticeAttempt = Database["public"]["Tables"]["practice_attempts"]["Row"];
export type InterviewSession = Database["public"]["Tables"]["interview_sessions"]["Row"];
export type InterviewTurn = Database["public"]["Tables"]["interview_turns"]["Row"];
export type InterviewReport = Database["public"]["Tables"]["interview_reports"]["Row"];
