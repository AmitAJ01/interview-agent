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
