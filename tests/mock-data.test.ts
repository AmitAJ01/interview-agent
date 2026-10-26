import { describe, it, expect } from "vitest";
import { INITIAL_MOCK_JDS, MOCK_DASHBOARD_DATA } from "@/lib/mock-data";

describe("Mock Data Provider & Integrity", () => {
  it("should have pre-seeded target job descriptions", () => {
    expect(INITIAL_MOCK_JDS.length).toBeGreaterThan(0);
    for (const jd of INITIAL_MOCK_JDS) {
      expect(jd.id).toBeDefined();
      expect(jd.title.length).toBeGreaterThan(0);
      expect(jd.company.length).toBeGreaterThan(0);
      expect(jd.raw_text.length).toBeGreaterThan(50);
      expect(Array.isArray(jd.parsed_skills)).toBe(true);
    }
  });

  it("should supply complete metrics and activity for dashboard preview", () => {
    expect(MOCK_DASHBOARD_DATA.metrics.activeJDs).toBeGreaterThanOrEqual(1);
    expect(MOCK_DASHBOARD_DATA.skillsBreakdown.length).toBeGreaterThan(0);
    expect(MOCK_DASHBOARD_DATA.recentActivity.length).toBeGreaterThan(0);
  });
});
