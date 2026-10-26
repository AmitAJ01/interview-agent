import { describe, it, expect } from "vitest";
import {
  validateResumeMetadata,
  extractTextFromResume,
  MAX_RESUME_FILE_SIZE,
} from "@/lib/resume-parser";

describe("Resume Parser & Validator", () => {
  describe("validateResumeMetadata", () => {
    it("accepts valid PDF file metadata within 5MB", () => {
      const result = validateResumeMetadata("Staff_Engineer_Resume.pdf", 250000, "application/pdf");
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it("accepts valid DOCX file metadata", () => {
      const result = validateResumeMetadata(
        "Resume_2026.docx",
        150000,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );
      expect(result.isValid).toBe(true);
    });

    it("accepts uppercase extensions (.PDF, .DOCX)", () => {
      const resPdf = validateResumeMetadata("MY_RESUME.PDF", 200000);
      const resDocx = validateResumeMetadata("MY_RESUME.DOCX", 200000);
      expect(resPdf.isValid).toBe(true);
      expect(resDocx.isValid).toBe(true);
    });

    it("rejects unsupported file formats (.txt, .png, .exe, .json)", () => {
      const invalidFiles = ["resume.txt", "cv.png", "malware.exe", "data.json", "resume.doc"];
      for (const fileName of invalidFiles) {
        const result = validateResumeMetadata(fileName, 10000);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain("Unsupported file format");
      }
    });

    it("rejects files exceeding 5MB limit", () => {
      const oversized = MAX_RESUME_FILE_SIZE + 1024;
      const result = validateResumeMetadata("huge_resume.pdf", oversized, "application/pdf");
      expect(result.isValid).toBe(false);
      expect(result.error).toContain("exceeds the 5 MB limit");
    });

    it("rejects empty 0-byte files", () => {
      const result = validateResumeMetadata("empty.pdf", 0, "application/pdf");
      expect(result.isValid).toBe(false);
      expect(result.error).toContain("empty");
    });

    it("rejects invalid MIME types when extension matches", () => {
      const result = validateResumeMetadata("fake.pdf", 5000, "image/jpeg");
      expect(result.isValid).toBe(false);
      expect(result.error).toContain("Invalid file type");
    });
  });

  describe("extractTextFromResume", () => {
    it("flags empty or corrupt files with clear error", async () => {
      const emptyBuffer = Buffer.from("");
      const result = await extractTextFromResume(emptyBuffer, "empty.pdf");
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("catches scanned or image-only documents lacking selectable text", async () => {
      // Buffer that fails to parse or produces <50 characters
      const dummyBuffer = Buffer.from("Not a real PDF header");
      const result = await extractTextFromResume(dummyBuffer, "scanned.pdf");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/unreadable|scanned|corrupt|damaged/i);
    });
  });
});
