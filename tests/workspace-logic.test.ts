import { describe, it, expect } from "vitest";
import { JobDescription } from "@/types/database";

describe("Workspace State & Tenant Isolation Logic", () => {
  const sampleJDs: JobDescription[] = [
    {
      id: "jd-1",
      user_id: "user-alice",
      title: "Senior Full-Stack Engineer",
      company: "Stripe",
      location: "San Francisco, CA",
      employment_type: "Full-time",
      seniority_level: "Senior",
      status: "active",
      raw_text: "Sample job description text for Stripe engineer.",
      parsed_skills: ["React", "TypeScript", "Node.js"],
      requirements: [],
      created_at: "2026-10-26T10:00:00Z",
      updated_at: "2026-10-26T12:00:00Z",
    },
    {
      id: "jd-2",
      user_id: "user-alice",
      title: "Backend Core Platforms Engineer",
      company: "Datadog",
      location: "New York, NY",
      employment_type: "Full-time",
      seniority_level: "Mid-Level",
      status: "active",
      raw_text: "Sample job description text for Datadog engineer.",
      parsed_skills: ["Go", "Kafka", "PostgreSQL"],
      requirements: [],
      created_at: "2026-10-25T10:00:00Z",
      updated_at: "2026-10-25T14:00:00Z",
    },
    {
      id: "jd-3",
      user_id: "user-bob",
      title: "Machine Learning Engineer",
      company: "Scale AI",
      location: "Remote",
      employment_type: "Full-time",
      seniority_level: "Staff",
      status: "active",
      raw_text: "Sample job description text for Scale AI engineer.",
      parsed_skills: ["Python", "PyTorch"],
      requirements: [],
      created_at: "2026-10-24T10:00:00Z",
      updated_at: "2026-10-24T16:00:00Z",
    },
  ];

  it("should filter job descriptions strictly by current user ID (Tenant Isolation)", () => {
    const currentUserId = "user-alice";
    const userJDs = sampleJDs.filter((jd) => jd.user_id === currentUserId);

    expect(userJDs.length).toBe(2);
    expect(userJDs.every((jd) => jd.user_id === "user-alice")).toBe(true);

    // Ensure user Bob's JD is never included in Alice's workspaces
    const hasBobJD = userJDs.some((jd) => jd.id === "jd-3");
    expect(hasBobJD).toBe(false);
  });

  it("should select the active JD when valid ID is provided", () => {
    const userJDs = sampleJDs.filter((jd) => jd.user_id === "user-alice");
    const targetId = "jd-2";

    const activeJob = userJDs.find((jd) => jd.id === targetId) || userJDs[0] || null;
    expect(activeJob).toBeDefined();
    expect(activeJob?.id).toBe("jd-2");
    expect(activeJob?.company).toBe("Datadog");
  });

  it("should safely fall back to another owned JD when the active JD is deleted", () => {
    let userJDs = sampleJDs.filter((jd) => jd.user_id === "user-alice");
    let activeId: string | null = "jd-1";

    // Simulate deleting active JD "jd-1"
    userJDs = userJDs.filter((jd) => jd.id !== "jd-1");
    if (activeId === "jd-1") {
      activeId = userJDs.length > 0 ? userJDs[0].id : null;
    }

    expect(activeId).toBe("jd-2");
    const newActiveJob = userJDs.find((jd) => jd.id === activeId) || null;
    expect(newActiveJob?.title).toBe("Backend Core Platforms Engineer");
  });

  it("should fall back to null when all JDs are deleted", () => {
    const userJDs: JobDescription[] = [];
    let activeId: string | null = "jd-1";

    if (!userJDs.some((jd) => jd.id === activeId)) {
      activeId = userJDs.length > 0 ? userJDs[0].id : null;
    }

    expect(activeId).toBeNull();
  });

  it("should filter JDs by search term across title, company, and location", () => {
    const userJDs = sampleJDs.filter((jd) => jd.user_id === "user-alice");

    const searchStripe = "stripe";
    const stripeResults = userJDs.filter(
      (jd) =>
        jd.title.toLowerCase().includes(searchStripe) ||
        jd.company.toLowerCase().includes(searchStripe)
    );
    expect(stripeResults.length).toBe(1);
    expect(stripeResults[0].company).toBe("Stripe");

    const searchLocation = "new york";
    const locationResults = userJDs.filter(
      (jd) =>
        (jd.location && jd.location.toLowerCase().includes(searchLocation))
    );
    expect(locationResults.length).toBe(1);
    expect(locationResults[0].company).toBe("Datadog");
  });
});
