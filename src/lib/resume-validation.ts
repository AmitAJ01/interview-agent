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
 * Safe for use in both client and server components.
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
