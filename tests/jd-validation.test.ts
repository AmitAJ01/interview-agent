import { describe, it, expect } from "vitest";
import {
  createJobDescriptionSchema,
  updateJobDescriptionSchema,
  roleProfileSchema,
} from "@/lib/validation";

describe("Job Description Input Validation", () => {
  it("should validate a complete, valid job description payload", () => {
    const validJD = {
      title: "Senior Full-Stack Engineer",
      company: "Stripe",
      location: "San Francisco, CA",
      employment_type: "Full-time",
      seniority_level: "Senior",
      raw_text: "We are seeking a Senior Full-Stack Engineer to architect resilient payment APIs using Node.js and PostgreSQL.",
    };

    const result = createJobDescriptionSchema.safeParse(validJD);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Senior Full-Stack Engineer");
      expect(result.data.company).toBe("Stripe");
      expect(result.data.seniority_level).toBe("Senior");
    }
  });

  it("should reject a job description when required fields are missing", () => {
    const missingCompany = {
      title: "Senior Full-Stack Engineer",
      raw_text: "We are seeking an engineer to build payment infrastructure.",
    };

    const result = createJobDescriptionSchema.safeParse(missingCompany);
    expect(result.success).toBe(false);
  });

  it("should reject job titles shorter than 2 characters", () => {
    const shortTitle = {
      title: "A",
      company: "Acme Corp",
      raw_text: "Looking for an experienced engineer to work on our web stack.",
    };

    const result = createJobDescriptionSchema.safeParse(shortTitle);
    expect(result.success).toBe(false);
    if (!result.success) {
      const titleError = result.error.issues.find((i) => i.path[0] === "title");
      expect(titleError).toBeDefined();
    }
  });

  it("should reject job description text shorter than 20 characters", () => {
    const shortText = {
      title: "Backend Engineer",
      company: "Acme Corp",
      raw_text: "Too short job text",
    };

    const result = createJobDescriptionSchema.safeParse(shortText);
    expect(result.success).toBe(false);
    if (!result.success) {
      const rawTextError = result.error.issues.find((i) => i.path[0] === "raw_text");
      expect(rawTextError).toBeDefined();
    }
  });

  it("should reject invalid seniority levels", () => {
    const invalidSeniority = {
      title: "Backend Engineer",
      company: "Acme Corp",
      seniority_level: "SuperExpertNinja",
      raw_text: "We are seeking an engineer to build high-scale cloud platforms.",
    };

    const result = createJobDescriptionSchema.safeParse(invalidSeniority);
    expect(result.success).toBe(false);
  });

  it("should require ID for updateJobDescriptionSchema", () => {
    const withoutId = {
      title: "Backend Engineer",
      company: "Acme Corp",
      raw_text: "Updated text that is at least twenty characters long.",
    };

    const result = updateJobDescriptionSchema.safeParse(withoutId);
    expect(result.success).toBe(false);

    const withId = {
      id: "jd-12345",
      ...withoutId,
    };
    const validResult = updateJobDescriptionSchema.safeParse(withId);
    expect(validResult.success).toBe(true);
  });

  it("should validate a typed RoleProfile structure", () => {
    const profile = {
      required_skills: ["TypeScript", "React", "PostgreSQL"],
      preferred_skills: ["Docker", "Kubernetes"],
      responsibilities: ["Design scalable APIs", "Lead architecture reviews"],
      experience_level: "Senior",
      interview_topics: ["Distributed Systems", "SQL Optimization"],
    };

    const result = roleProfileSchema.safeParse(profile);
    expect(result.success).toBe(true);
  });
});
