import { z } from "zod";

export const jobDescriptionSchema = z.object({
  title: z.string().min(2, "Job title must be at least 2 characters").max(100),
  company: z.string().min(1, "Company name is required").max(100),
  location: z.string().optional().default("Remote"),
  employment_type: z.string().optional().default("Full-time"),
  seniority_level: z.enum(["Junior", "Mid-Level", "Senior", "Staff", "Engineering Manager"]).default("Senior"),
  raw_text: z.string().min(20, "Job description text must be at least 20 characters"),
  parsed_skills: z.array(z.string()).default([]),
  requirements: z.array(z.string()).default([]),
});

export type CreateJobDescriptionInput = z.infer<typeof jobDescriptionSchema>;

export const profileUpdateSchema = z.object({
  full_name: z.string().min(1).max(100).optional(),
  target_role: z.string().min(1).max(100).optional(),
  years_of_experience: z.number().min(0).max(50).optional(),
  preferred_tech_stack: z.array(z.string()).optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
