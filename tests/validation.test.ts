import { describe, it, expect } from "vitest";
import { jobDescriptionSchema, profileUpdateSchema } from "@/lib/validation";

describe("Schema Validation (Zod)", () => {
  it("should validate a complete and valid job description", () => {
    const validData = {
      title: "Senior Backend Engineer",
      company: "Stripe",
      location: "San Francisco, CA",
      employment_type: "Full-time",
      seniority_level: "Senior",
      raw_text: "We are seeking a senior backend engineer to design scalable financial infrastructure with Go and PostgreSQL.",
      parsed_skills: ["Go", "PostgreSQL", "System Design"],
      requirements: ["5+ years experience", "Distributed systems proficiency"],
    };

    const result = jobDescriptionSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Senior Backend Engineer");
      expect(result.data.company).toBe("Stripe");
    }
  });

  it("should reject a job description with too short text", () => {
    const invalidData = {
      title: "Dev",
      company: "Company",
      raw_text: "Too short",
    };

    const result = jobDescriptionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("should validate valid profile update fields", () => {
    const validProfile = {
      full_name: "Jane Doe",
      target_role: "Staff Infrastructure Engineer",
      years_of_experience: 8,
      preferred_tech_stack: ["Go", "Rust", "Kubernetes"],
    };

    const result = profileUpdateSchema.safeParse(validProfile);
    expect(result.success).toBe(true);
  });

  it("should reject negative years of experience", () => {
    const invalidProfile = {
      years_of_experience: -3,
    };

    const result = profileUpdateSchema.safeParse(invalidProfile);
    expect(result.success).toBe(false);
  });
});
