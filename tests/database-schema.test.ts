import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

describe("Database Migration & RLS Security Policies", () => {
  const migrationsDir = path.resolve(__dirname, "../supabase/migrations");
  const schemaFile = path.join(migrationsDir, "20261026000001_initial_schema.sql");
  const rlsFile = path.join(migrationsDir, "20261026000002_rls_policies.sql");

  it("should have migration files present in the migrations folder", () => {
    expect(fs.existsSync(schemaFile)).toBe(true);
    expect(fs.existsSync(rlsFile)).toBe(true);
  });

  it("should contain all required core tables in initial schema", () => {
    const schemaSql = fs.readFileSync(schemaFile, "utf-8");
    const requiredTables = [
      "profiles",
      "job_descriptions",
      "resumes",
      "resume_analyses",
      "practice_questions",
      "practice_attempts",
      "interview_sessions",
      "interview_turns",
      "interview_reports",
    ];

    for (const table of requiredTables) {
      expect(schemaSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
    }
  });

  it("should enforce ROW LEVEL SECURITY on every user table in RLS migration", () => {
    const rlsSql = fs.readFileSync(rlsFile, "utf-8");
    const userTables = [
      "profiles",
      "job_descriptions",
      "resumes",
      "resume_analyses",
      "practice_questions",
      "practice_attempts",
      "interview_sessions",
      "interview_turns",
      "interview_reports",
    ];

    for (const table of userTables) {
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it("should ensure tenant isolation via auth.uid() in RLS policies", () => {
    const rlsSql = fs.readFileSync(rlsFile, "utf-8");
    expect(rlsSql).toContain("auth.uid() = id");
    expect(rlsSql).toContain("auth.uid() = user_id");
  });
});
