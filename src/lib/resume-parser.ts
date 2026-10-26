export const MAX_RESUME_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_RESUME_EXTENSIONS = [".pdf", ".docx"] as const;

export const ALLOWED_RESUME_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream", // Some browsers report docx as octet-stream
] as const;

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates file size, file extension, and MIME type.
 */
export function validateResumeMetadata(
  fileName: string,
  fileSize: number,
  mimeType?: string
): ValidationResult {
  if (!fileName || typeof fileName !== "string") {
    return { isValid: false, error: "File name is required." };
  }

  const lowerName = fileName.toLowerCase();
  const hasValidExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return {
      isValid: false,
      error: "Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx).",
    };
  }

  if (fileSize <= 0) {
    return { isValid: false, error: "The selected file is empty." };
  }

  if (fileSize > MAX_RESUME_FILE_SIZE) {
    return {
      isValid: false,
      error: `File size exceeds the 5 MB limit (current: ${(fileSize / (1024 * 1024)).toFixed(1)} MB).`,
    };
  }

  if (mimeType && mimeType !== "application/octet-stream") {
    const isAllowedMime = (ALLOWED_RESUME_MIME_TYPES as readonly string[]).includes(mimeType);
    if (!isAllowedMime) {
      return {
        isValid: false,
        error: "Invalid file type. Please upload a PDF or Word document.",
      };
    }
  }

  return { isValid: true };
}

/**
 * Parses PDF buffer into raw text using pdf-parse with fallback compatibility.
 */
async function parsePdfBuffer(buffer: Buffer): Promise<string> {
  const pdfModule = (await import("pdf-parse")) as unknown as {
    PDFParse?: new (options: { data: Buffer }) => {
      getText: () => Promise<{ text?: string }>;
      destroy?: () => Promise<void>;
    };
    default?: (buffer: Buffer) => Promise<{ text?: string }>;
  };
  
  if (typeof pdfModule.PDFParse === "function") {
    const parser = new pdfModule.PDFParse({ data: buffer });
    try {
      const res = await parser.getText();
      return res?.text || "";
    } finally {
      if (typeof parser.destroy === "function") {
        await parser.destroy();
      }
    }
  } else if (typeof pdfModule === "function") {
    const fn = pdfModule as unknown as (b: Buffer) => Promise<{ text?: string }>;
    const data = await fn(buffer);
    return data.text || "";
  } else if (typeof pdfModule.default === "function") {
    const data = await pdfModule.default(buffer);
    return data.text || "";
  }

  throw new Error("Unable to load PDF parser module.");
}

/**
 * Parses DOCX buffer into raw text using mammoth.
 */
async function parseDocxBuffer(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value || "";
}

export interface ParsedResumeResult {
  success: boolean;
  text?: string;
  error?: string;
}

/**
 * Safely extracts textual content from a PDF or DOCX buffer.
 * Validates readability and catches scanned/unreadable documents.
 */
export async function extractTextFromResume(
  buffer: Buffer,
  fileName: string
): Promise<ParsedResumeResult> {
  const lowerName = fileName.toLowerCase();

  try {
    if (!buffer || buffer.length === 0) {
      return {
        success: false,
        text: "",
        error: "Document file is empty or corrupted.",
      };
    }

    let rawText = "";

    if (lowerName.endsWith(".pdf")) {
      rawText = await parsePdfBuffer(buffer);
    } else if (lowerName.endsWith(".docx")) {
      rawText = await parseDocxBuffer(buffer);
    } else {
      return {
        success: false,
        text: "",
        error: "Unsupported file extension. Only .pdf and .docx are supported.",
      };
    }

    // Clean null characters and excessive whitespace
    const sanitized = rawText
      .replace(/\0/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    // Check for unreadable / image-only scanned files
    if (sanitized.length < 50) {
      return {
        success: false,
        text: sanitized,
        error:
          "Unable to extract readable text. This document appears to be an image-only scan or empty. Please upload a resume with selectable text.",
      };
    }

    return {
      success: true,
      text: sanitized,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Parsing failure";
    return {
      success: false,
      text: "",
      error: `Could not parse document: ${message}. Please check if the file is password-protected or corrupted.`,
    };
  }
}
