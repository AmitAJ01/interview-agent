import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";
import {
  validateResumeMetadata,
  extractTextFromResume,
  MAX_RESUME_FILE_SIZE,
} from "@/lib/resume-parser";

const req = createRequire(import.meta.url);
const JSZip = req("jszip");

const VALID_PDF_SAMPLE = Buffer.from(
  `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>
endobj
4 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
5 0 obj
<< /Length 200 >>
stream
BT
/F1 12 Tf
100 700 Td
(Alex Smith - Senior Distributed Systems Engineer with 8 years of experience designing scalable microservices in Go and PostgreSQL.) Tj
ET
endstream
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000261 00000 n 
0000000340 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
525
%%EOF`
);

const SCANNED_PDF_SAMPLE = Buffer.from(
  `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 0 >>
stream
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000216 00000 n 
trailer
<< /Size 5 /Root 1 0 R >>
startxref
266
%%EOF`
);

const CORRUPT_PDF_SAMPLE = Buffer.from(
  "%PDF-1.4\ncorrupted content that does not form a valid pdf xref tree or trailer"
);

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
      const result = await extractTextFromResume(SCANNED_PDF_SAMPLE, "scanned_invoice.pdf");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/unreadable|scanned|image-only/i);
    });

    it("extracts text cleanly from a valid PDF document using configured worker", async () => {
      const result = await extractTextFromResume(VALID_PDF_SAMPLE, "alex_smith_resume.pdf");
      expect(result.success).toBe(true);
      expect(result.text).toBeDefined();
      expect(result.text).toContain("Alex Smith");
      expect(result.text).toContain("Senior Distributed Systems Engineer");
      expect(result.text!.length).toBeGreaterThan(50);
    });

    it("handles corrupt PDF documents with friendly error without path leakage", async () => {
      const result = await extractTextFromResume(CORRUPT_PDF_SAMPLE, "corrupted.pdf");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/damaged|corrupted|valid/i);
      // Ensure no server filesystem paths are leaked
      expect(result.error).not.toMatch(/[a-zA-Z]:\\|\.next|node_modules/i);
    });

    it("handles corrupt DOCX documents with user-friendly error", async () => {
      const corruptDocx = Buffer.from("Not a real docx zip archive");
      const result = await extractTextFromResume(corruptDocx, "broken.docx");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/damaged|corrupted|could not extract/i);
      expect(result.error).not.toMatch(/[a-zA-Z]:\\|\.next|node_modules/i);
    });

    it("extracts text cleanly from a valid DOCX document", async () => {
      const zip = new JSZip();
      zip.file(
        "word/document.xml",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Taylor Johnson - Senior Infrastructure Architect with 9 years of AWS, Docker, Kubernetes, and distributed systems experience.</w:t></w:r></w:p></w:body></w:document>'
      );
      const docxBuffer = (await zip.generateAsync({ type: "nodebuffer" })) as Buffer;
      const result = await extractTextFromResume(docxBuffer, "taylor_resume.docx");
      expect(result.success).toBe(true);
      expect(result.text).toContain("Taylor Johnson");
      expect(result.text).toContain("Senior Infrastructure Architect");
      expect(result.text).toContain("Kubernetes");
    });
  });
});
