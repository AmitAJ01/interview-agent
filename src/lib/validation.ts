import { z } from "zod";

export const seniorityLevels = [
  "Junior",
  "Mid-Level",
  "Senior",
  "Staff",
  "Engineering Manager",
] as const;

export const createJobDescriptionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Job title must be at least 2 characters")
    .max(120, "Job title cannot exceed 120 characters"),
  company: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(100, "Company name cannot exceed 100 characters"),
  location: z
    .string()
    .trim()
    .max(100, "Location cannot exceed 100 characters")
    .optional()
    .default("Remote"),
  employment_type: z
    .string()
    .trim()
    .max(50)
    .optional()
    .default("Full-time"),
  seniority_level: z.enum(seniorityLevels).default("Senior"),
  raw_text: z
    .string()
    .trim()
    .min(20, "Job description text must be at least 20 characters")
    .max(50000, "Job description cannot exceed 50,000 characters"),
});

export type CreateJobDescriptionInput = z.infer<typeof createJobDescriptionSchema>;

export const updateJobDescriptionSchema = createJobDescriptionSchema.extend({
  id: z.string().min(1, "Job Description ID is required"),
});

export type UpdateJobDescriptionInput = z.infer<typeof updateJobDescriptionSchema>;

// Alias for backwards-compatibility
export const jobDescriptionSchema = createJobDescriptionSchema.extend({
  parsed_skills: z.array(z.string()).default([]),
  requirements: z.any().optional(),
});

export const roleProfileSchema = z.object({
  required_skills: z.array(z.string()),
  preferred_skills: z.array(z.string()),
  responsibilities: z.array(z.string()),
  experience_level: z.enum(seniorityLevels),
  interview_topics: z.array(z.string()),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().min(1).max(100).optional(),
  target_role: z.string().min(1).max(100).optional(),
  years_of_experience: z.number().min(0).max(50).optional(),
  preferred_tech_stack: z.array(z.string()).optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const submitAttemptSchema = z.object({
  question_id: z.string().min(1, "Question ID is required"),
  code_or_answer: z
    .string()
    .trim()
    .min(1, "Answer cannot be empty")
    .max(20000, "Answer cannot exceed 20,000 characters"),
  self_rating: z.enum(["passed", "partially_passed", "failed"]).optional(),
});

export const generateQuestionSchema = z.object({
  job_id: z.string().min(1, "Job ID is required"),
  category: z.enum(["dsa", "core_cs", "sql", "role_specific"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  question_type: z.enum(["coding", "conceptual", "mcq"]).optional(),
});

export const interviewerPersonas = ["realistic_sde", "friendly_mentor", "strict_senior"] as const;

export const createInterviewSessionSchema = z.object({
  job_id: z.string().min(1, "Job Workspace ID is required"),
  interview_type: z.enum(["mixed", "technical", "system_design", "behavioral"]),
  target_duration_mins: z.union([z.literal(15), z.literal(25), z.literal(45)]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  interviewer_persona: z.enum(interviewerPersonas).default("realistic_sde"),
  resume_analysis_id: z.string().optional(),
});

export const submitTurnSchema = z.object({
  session_id: z.string().min(1, "Session ID is required"),
  turn_number: z.number().int().positive("Turn number must be positive"),
  candidate_answer: z
    .string()
    .trim()
    .min(1, "Answer cannot be empty")
    .max(10000, "Answer cannot exceed 10,000 characters"),
});
