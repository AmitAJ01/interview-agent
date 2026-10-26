export {
  MAX_RESUME_FILE_SIZE,
  ALLOWED_RESUME_EXTENSIONS,
  ALLOWED_RESUME_MIME_TYPES,
  type ValidationResult,
  validateResumeMetadata,
} from "./resume-validation";

let isWorkerConfigured = false;

interface PDFParseInstance {
  getText: () => Promise<{ text?: string }>;
  destroy?: () => Promise<void>;
}

interface PDFParseConstructor {
  new (options: { data: Buffer | Uint8Array }): PDFParseInstance;
  setWorker?: (workerSrc?: string) => string;
}

/**
 * Configures the PDF.js worker using supported official APIs.
 * Ensures resolution succeeds across development, production, and test environments.
 */
async function ensurePdfWorker(PDFParseClass: PDFParseConstructor): Promise<void> {
  if (isWorkerConfigured) return;

  try {
    const { createRequire } = await import("node:module");
    const { pathToFileURL } = await import("node:url");
    const req = createRequire(import.meta.url);
    const workerPath = req.resolve("pdfjs-dist/build/pdf.worker.mjs");
    const workerUrl = pathToFileURL(workerPath).href;

    if (typeof PDFParseClass.setWorker === "function") {
      PDFParseClass.setWorker(workerUrl);
    }

    try {
      // @ts-expect-error Worker module is an untyped mjs asset in pdfjs-dist
      const workerModule = await import("pdfjs-dist/build/pdf.worker.mjs");
      if (workerModule?.WorkerMessageHandler) {
        // @ts-expect-error Global worker configuration
        globalThis.pdfjsWorker = { WorkerMessageHandler: workerModule.WorkerMessageHandler };
      }
    } catch {
      // In case direct import is constrained, PDFParseClass.setWorker is already configured
    }

    isWorkerConfigured = true;
  } catch {
    try {
      if (typeof PDFParseClass.setWorker === "function") {
        PDFParseClass.setWorker("pdfjs-dist/build/pdf.worker.mjs");
      }
      isWorkerConfigured = true;
    } catch {
      // Allow parse to proceed with default
    }
  }
}

/**
 * Parses PDF buffer into raw text using pdf-parse with fallback compatibility.
 * Runs exclusively in server Node.js runtime.
 */
async function parsePdfBuffer(buffer: Buffer): Promise<string> {
  if (typeof process === "undefined" || !process.versions?.node) {
    throw new Error("PDF parsing requires the Node.js server runtime.");
  }

  const pdfModule = (await import("pdf-parse")) as unknown as {
    PDFParse?: PDFParseConstructor;
    default?: PDFParseConstructor | ((b: Buffer) => Promise<{ text?: string }>);
  };

  const PDFParseClass =
    pdfModule.PDFParse ||
    (typeof pdfModule.default === "function" ? (pdfModule.default as PDFParseConstructor) : undefined);

  if (PDFParseClass && typeof PDFParseClass === "function") {
    await ensurePdfWorker(PDFParseClass);
    const parser = new PDFParseClass({ data: buffer });
    try {
      const res = await parser.getText();
      return res?.text || "";
    } finally {
      if (typeof parser.destroy === "function") {
        await parser.destroy();
      }
    }
  } else if (typeof pdfModule.default === "function") {
    const fn = pdfModule.default as unknown as (b: Buffer) => Promise<{ text?: string }>;
    const data = await fn(buffer);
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
    const errorName = err && typeof err === "object" && "name" in err ? String(err.name) : "";
    const errorMessage = err instanceof Error ? err.message : String(err);

    let friendlyError =
      "Could not extract text from the document. Please ensure it is a valid, unencrypted PDF or DOCX file.";

    if (errorName === "PasswordException" || /password/i.test(errorMessage)) {
      friendlyError =
        "This document is password-protected. Please upload an unencrypted version of your resume.";
    } else if (
      errorName === "InvalidPDFException" ||
      errorName === "FormatError" ||
      /invalid pdf|corrupt|damaged|malformed/i.test(errorMessage)
    ) {
      friendlyError = "The uploaded file is damaged or corrupted. Please check the file and try again.";
    }

    return {
      success: false,
      text: "",
      error: friendlyError,
    };
  }
}
