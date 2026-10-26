import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { isSupabaseConfigured, isGeminiConfigured } from "@/lib/env";

describe("Environment Configuration & Free-Tier Guardrails", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should return false when Supabase environment variables are missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("should return false when Supabase variables contain placeholder values", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-id.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-anon-key-here";
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("should return true when legitimate Supabase credentials are provided", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abcdefghijklmnopqrst.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSJ9.fakeValidKeyStringForTesting12345";
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("should return false when Gemini API key is missing or is placeholder", () => {
    delete process.env.GEMINI_API_KEY;
    expect(isGeminiConfigured()).toBe(false);

    process.env.GEMINI_API_KEY = "your-gemini-api-key-here";
    expect(isGeminiConfigured()).toBe(false);
  });

  it("should return true when a real-length Gemini API key is provided", () => {
    process.env.GEMINI_API_KEY = "AIzaSyD-valid-mock-gemini-api-key-string";
    expect(isGeminiConfigured()).toBe(true);
  });
});
