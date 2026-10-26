export type SeniorityLevel =
  | "Junior"
  | "Mid-Level"
  | "Senior"
  | "Staff"
  | "Engineering Manager";

export interface RoleProfile {
  required_skills: string[];
  preferred_skills: string[];
  responsibilities: string[];
  experience_level: SeniorityLevel;
  interview_topics: string[];
}
