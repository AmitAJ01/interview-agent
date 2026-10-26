import { describe, it, expect } from "vitest";
import { extractRoleProfileLocal, enhanceRoleProfileWithAI } from "@/lib/jd-extractor";

describe("JD Intelligence Foundation & Local Extractor", () => {
  it("should extract core competencies, responsibilities, and interview topics from a realistic JD", () => {
    const title = "Senior Backend Engineer";
    const rawText = `
About the Role:
We are looking for a Senior Backend Engineer to join our core payments infrastructure team.

Responsibilities:
- Build high-throughput REST APIs and microservices.
- Design reliable database schemas with PostgreSQL.
- Architect event-driven systems using Kafka and Redis.
- Drive code quality and mentor junior engineers.

Requirements:
- 5+ years of experience with Go, Python, or Node.js.
- Strong expertise in PostgreSQL, query planning, and schema design.
- Hands-on experience with Docker and Kubernetes.

Nice to Have / Preferred:
- Experience with GraphQL and AWS serverless architectures.
- Familiarity with PCI compliance.
    `;

    const profile = extractRoleProfileLocal(title, rawText);

    expect(profile.experience_level).toBe("Senior");
    expect(profile.required_skills).toContain("PostgreSQL");
    expect(profile.required_skills).toContain("Docker");
    expect(profile.required_skills).toContain("Kubernetes");

    // Preferred section check
    expect(profile.preferred_skills).toContain("GraphQL");
    expect(profile.preferred_skills).toContain("AWS");

    // Responsibilities check
    expect(profile.responsibilities.length).toBeGreaterThanOrEqual(1);

    // Interview topics check
    expect(profile.interview_topics.length).toBeGreaterThan(0);
    const hasPostgresTopic = profile.interview_topics.some((t) => t.includes("PostgreSQL"));
    expect(hasPostgresTopic).toBe(true);
  });

  it("should detect Staff experience level from job title", () => {
    const title = "Staff Infrastructure Architect";
    const rawText = "Lead our distributed computing cluster and Kubernetes platform.";
    const profile = extractRoleProfileLocal(title, rawText);
    expect(profile.experience_level).toBe("Staff");
  });

  it("should detect Junior experience level from job title", () => {
    const title = "Junior Frontend Developer";
    const rawText = "Build user interfaces using React and modern CSS.";
    const profile = extractRoleProfileLocal(title, rawText);
    expect(profile.experience_level).toBe("Junior");
  });

  it("should supply sensible fallback skills and interview topics when no catalog skills match", () => {
    const title = "Specialized Automation Engineer";
    const rawText = "Work on internal proprietary assembly lines and proprietary hardware.";
    const profile = extractRoleProfileLocal(title, rawText);

    expect(profile.required_skills.length).toBeGreaterThan(0);
    expect(profile.interview_topics).toContain("Data Structures & Algorithmic Problem Solving");
    expect(profile.responsibilities.length).toBeGreaterThan(0);
  });

  it("should handle enhanceRoleProfileWithAI gracefully without crashing when key is unconfigured or unavailable", async () => {
    const result = await enhanceRoleProfileWithAI("Backend Engineer", "A sample job posting description.");
    // In test environment without mock Gemini or without valid live key, it returns success: false gracefully
    expect(result).toBeDefined();
    expect(typeof result.success).toBe("boolean");
    if (!result.success) {
      expect(result.message).toBeDefined();
    }
  });
});
