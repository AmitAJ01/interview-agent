import crypto from "crypto";
import { getEmbeddingProvider } from "@/lib/rag/embeddings";
import { IngestionOptions } from "@/types/rag";

export interface ParsedChunk {
  chunkIndex: number;
  chunk_index: number;
  sectionHeading: string;
  section_heading: string;
  sectionPath: string;
  heading_path: string;
  content: string;
  tokenCount: number;
  token_count: number;
  contentHash: string;
  content_hash: string;
}

/**
 * Computes a deterministic SHA-256 hash of a string.
 */
export function computeContentHash(content: string): string {
  return crypto.createHash("sha256").update(content.trim()).digest("hex");
}

/**
 * Estimates the token count of a text string (approximately 4 characters per token).
 */
export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Heading-Aware Document Chunker
 * Splits Markdown or plain text documents into cohesive chunks respecting section boundaries (#, ##, ###)
 * and paragraphs, preserving section path hierarchy and applying configurable sliding overlap.
 */
export function chunkDocument(
  rawContent: string,
  options: {
    targetTokens?: number; // e.g. 500
    overlapTokens?: number; // e.g. 80
  } = {}
): ParsedChunk[] {
  const targetTokens = options.targetTokens || 500;
  const overlapTokens = options.overlapTokens || 80;

  if (!rawContent || !rawContent.trim()) {
    return [];
  }

  // 1. Break down into heading sections
  const lines = rawContent.split(/\r?\n/);
  interface SectionBlock {
    heading: string;
    path: string;
    text: string;
  }

  const sections: SectionBlock[] = [];
  let currentHeading = "Introduction";
  let currentPath = "Introduction";
  let currentLines: string[] = [];
  const headingStack: string[] = ["Introduction"];

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      if (currentLines.length > 0) {
        sections.push({
          heading: currentHeading,
          path: headingStack.join(" > "),
          text: currentLines.join("\n").trim(),
        });
        currentLines = [];
      }

      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();
      currentHeading = title;

      // Adjust heading hierarchy stack
      while (headingStack.length >= level) {
        headingStack.pop();
      }
      headingStack.push(title);
      currentPath = headingStack.join(" > ");
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.length > 0) {
    sections.push({
      heading: currentHeading,
      path: currentPath,
      text: currentLines.join("\n").trim(),
    });
  }

  // 2. Subdivide sections that exceed target tokens into overlapping chunks
  const chunks: ParsedChunk[] = [];
  let globalChunkIndex = 0;

  for (const sec of sections) {
    if (!sec.text) continue;

    const paragraphs = sec.text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    let currentChunkParagraphs: string[] = [];
    let currentTokens = 0;

    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const p = paragraphs[pIdx].trim();
      const pTokens = estimateTokenCount(p);

      if (currentTokens + pTokens > targetTokens && currentChunkParagraphs.length > 0) {
        // Finalize chunk
        const chunkText = currentChunkParagraphs.join("\n\n").trim();
        if (chunkText) {
          const idx = globalChunkIndex++;
          const tCount = estimateTokenCount(chunkText);
          const hash = computeContentHash(chunkText);
          chunks.push({
            chunkIndex: idx,
            chunk_index: idx,
            sectionHeading: sec.heading,
            section_heading: sec.heading,
            sectionPath: sec.path,
            heading_path: sec.path,
            content: chunkText,
            tokenCount: tCount,
            token_count: tCount,
            contentHash: hash,
            content_hash: hash,
          });
        }

        // Apply overlap: keep the last paragraph if it fits within overlap bounds
        const lastP = currentChunkParagraphs[currentChunkParagraphs.length - 1];
        const lastPTokens = estimateTokenCount(lastP);

        if (lastPTokens <= overlapTokens) {
          currentChunkParagraphs = [lastP, p];
          currentTokens = lastPTokens + pTokens;
        } else {
          currentChunkParagraphs = [p];
          currentTokens = pTokens;
        }
      } else {
        currentChunkParagraphs.push(p);
        currentTokens += pTokens;
      }
    }

    if (currentChunkParagraphs.length > 0) {
      const chunkText = currentChunkParagraphs.join("\n\n").trim();
      if (chunkText) {
        const idx = globalChunkIndex++;
        const tCount = estimateTokenCount(chunkText);
        const hash = computeContentHash(chunkText);
        chunks.push({
          chunkIndex: idx,
          chunk_index: idx,
          sectionHeading: sec.heading,
          section_heading: sec.heading,
          sectionPath: sec.path,
          heading_path: sec.path,
          content: chunkText,
          tokenCount: tCount,
          token_count: tCount,
          contentHash: hash,
          content_hash: hash,
        });
      }
    }
  }

  return chunks;
}

/**
 * Standard Ingestion Pipeline
 * Validates, chunks, hashes, and generates embeddings for a technical document.
 */
export async function processDocumentIngestion(
  options: IngestionOptions
): Promise<{
  contentHash: string;
  chunks: Array<ParsedChunk & { embedding: number[] }>;
  tokenCount: number;
}> {
  const { rawContent, targetChunkTokens, overlapTokens } = options;

  if (!rawContent || !rawContent.trim()) {
    throw new Error("Cannot ingest empty content.");
  }

  const documentContentHash = computeContentHash(rawContent);
  const parsedChunks = chunkDocument(rawContent, {
    targetTokens: targetChunkTokens || 500,
    overlapTokens: overlapTokens || 80,
  });

  if (parsedChunks.length === 0) {
    throw new Error("No valid chunks could be extracted from document content.");
  }

  // Generate vector embeddings via active provider (Gemini or Deterministic)
  const embeddingProvider = getEmbeddingProvider();
  const chunkTexts = parsedChunks.map(
    (c) => `${c.sectionPath}\n\n${c.content}`
  );

  const embeddings = await embeddingProvider.embedBatch(chunkTexts);

  const enrichedChunks = parsedChunks.map((chunk, idx) => ({
    ...chunk,
    embedding: embeddings[idx],
  }));

  const totalTokens = parsedChunks.reduce((acc, c) => acc + c.tokenCount, 0);

  return {
    contentHash: documentContentHash,
    chunks: enrichedChunks,
    tokenCount: totalTokens,
  };
}
