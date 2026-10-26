import { describe, it, expect } from "vitest";
import {
  chunkDocument,
  computeContentHash,
  estimateTokenCount,
} from "@/lib/rag/ingestion";
import {
  cosineSimilarity,
  normalizeVector,
  DeterministicEmbeddingProvider,
} from "@/lib/rag/embeddings";
import { retrieveRelevantPassages } from "@/lib/rag/retriever";
import { verifyCitations, generateGroundedAnswer } from "@/lib/rag/generator";
import { RawCitationItem, RetrievedPassage } from "@/types/rag";

describe("Phase 7: RAG Pipeline - Ingestion & Chunking", () => {
  it("computes deterministic SHA-256 content hashes", () => {
    const text1 = "PostgreSQL multi-version concurrency control (MVCC) maintains data consistency.";
    const text2 = "PostgreSQL multi-version concurrency control (MVCC) maintains data consistency.";
    const text3 = "Different text content altogether.";

    const hash1 = computeContentHash(text1);
    const hash2 = computeContentHash(text2);
    const hash3 = computeContentHash(text3);

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
  });

  it("estimates token counts conservatively", () => {
    const text = "A".repeat(400);
    const tokens = estimateTokenCount(text);
    expect(tokens).toBe(100);
  });

  it("chunks markdown documents respecting headings and section boundaries", () => {
    const markdown = `# Architecture Overview
This is the system architecture overview explaining high level microservices.

## Data Layer
PostgreSQL is used as the primary relational database with MVCC isolation.
Redis is utilized as an in-memory caching layer with TTL eviction policies.

## Messaging Layer
Apache Kafka is utilized for asynchronous event streams with partitioned topics.`;

    const chunks = chunkDocument(markdown, {
      targetTokens: 100,
      overlapTokens: 20,
    });

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0].chunk_index).toBe(0);
    expect(chunks[0].heading_path).toBeDefined();

    // Verify heading context is preserved
    const dataLayerChunk = chunks.find((c) => c.content.includes("PostgreSQL"));
    expect(dataLayerChunk).toBeDefined();
    expect(dataLayerChunk?.heading_path).toContain("Data Layer");

    const kafkaChunk = chunks.find((c) => c.content.includes("Kafka"));
    expect(kafkaChunk).toBeDefined();
    expect(kafkaChunk?.heading_path).toContain("Messaging Layer");
  });
});

describe("Phase 7: RAG Pipeline - Vector Embeddings & Similarity", () => {
  const provider = new DeterministicEmbeddingProvider();

  it("generates 768-dimensional normalized embedding vectors", async () => {
    const embedding = await provider.generateEmbedding("PostgreSQL MVCC snapshot isolation");
    expect(embedding.length).toBe(768);

    // Compute magnitude (norm should be ~1.0)
    const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    expect(norm).toBeCloseTo(1.0, 3);
  });

  it("computes accurate cosine similarity between vectors", () => {
    const v1 = normalizeVector([1, 0, 0]);
    const v2 = normalizeVector([1, 0, 0]);
    const v3 = normalizeVector([0, 1, 0]);
    const v4 = normalizeVector([-1, 0, 0]);

    // Collinear
    expect(cosineSimilarity(v1, v2)).toBeCloseTo(1.0, 4);
    // Orthogonal
    expect(cosineSimilarity(v1, v3)).toBeCloseTo(0.0, 4);
    // Opposite
    expect(cosineSimilarity(v1, v4)).toBeCloseTo(-1.0, 4);
  });

  it("yields higher similarity for semantically related technical texts than unrelated ones", async () => {
    const textA = "PostgreSQL MVCC transaction snapshot isolation level repeatable read";
    const textB = "Database transaction isolation read committed postgresql multiversion";
    const textC = "Baking artisan sourdough bread with whole wheat flour in a dutch oven";

    const embA = await provider.generateEmbedding(textA);
    const embB = await provider.generateEmbedding(textB);
    const embC = await provider.generateEmbedding(textC);

    const simRelated = cosineSimilarity(embA, embB);
    const simUnrelated = cosineSimilarity(embA, embC);

    expect(simRelated).toBeGreaterThan(simUnrelated);
  });
});

describe("Phase 7: RAG Pipeline - Semantic Retriever & Fallbacks", () => {
  it("retrieves relevant passages from curated sources with scores and metadata", async () => {
    const result = await retrieveRelevantPassages({
      query: "PostgreSQL MVCC transaction isolation Read Committed",
      top_k: 3,
      threshold: 0.25,
      topic: "dbms",
    });

    expect(result.passages.length).toBeGreaterThan(0);
    expect(result.passages.length).toBeLessThanOrEqual(3);

    const topPassage = result.passages[0];
    expect(topPassage.similarity_score).toBeGreaterThanOrEqual(0.25);
    expect(topPassage.source_title).toContain("PostgreSQL");
    expect(topPassage.canonical_url).toBeDefined();
    expect(topPassage.content.length).toBeGreaterThan(50);
    expect(result.metrics.latency_ms).toBeGreaterThanOrEqual(0);
  });

  it("filters out irrelevant queries when similarity falls below threshold", async () => {
    const result = await retrieveRelevantPassages({
      query: "How to crochet a wool sweater for winter in Paris",
      top_k: 5,
      threshold: 0.85, // strict threshold
    });

    // Unrelated text should not meet high threshold
    expect(result.passages.length).toBe(0);
  });

  it("respects topic filtering during retrieval", async () => {
    const result = await retrieveRelevantPassages({
      query: "TCP handshake connection establishment",
      top_k: 5,
      threshold: 0.20,
      topic: "networking",
    });

    expect(result.passages.length).toBeGreaterThan(0);
    for (const p of result.passages) {
      expect(p.source_title).toMatch(/RFC|MDN|Network/i);
    }
  });
});

describe("Phase 7: RAG Pipeline - Citation Verification & Hallucination Defense", () => {
  const dummyPassages = [
    {
      chunk_id: "chunk-pg-1",
      source_id: "src-pg",
      source_title: "PostgreSQL 16 Official Documentation",
      publisher: "The PostgreSQL Global Development Group",
      canonical_url: "https://www.postgresql.org/docs/16/mvcc.html",
      heading_path: "Concurrency Control > MVCC",
      content:
        "In PostgreSQL, multi-version concurrency control (MVCC) ensures data consistency. Each transaction sees a snapshot of data taken at the start of the query or transaction.",
      similarity_score: 0.88,
      rank: 1,
    },
  ];

  it("verifies and keeps citations that contain exact substrings from retrieved passages", () => {
    const rawCitations: RawCitationItem[] = [
      {
        source_title: "PostgreSQL 16 Official Documentation",
        quote_snippet: "multi-version concurrency control (MVCC) ensures data consistency",
      },
    ];

    const verified = verifyCitations(rawCitations, dummyPassages as unknown as RetrievedPassage[]);
    expect(verified.length).toBe(1);
    expect(verified[0].chunk_id).toBe("chunk-pg-1");
    expect(verified[0].canonical_url).toBe("https://www.postgresql.org/docs/16/mvcc.html");
  });

  it("strips hallucinated citations that do not exist in retrieved passages", () => {
    const rawCitations: RawCitationItem[] = [
      {
        source_title: "PostgreSQL 16 Official Documentation",
        quote_snippet: "PostgreSQL automatically compiles SQL queries to WebAssembly for edge execution",
      },
    ];

    const verified = verifyCitations(rawCitations, dummyPassages as unknown as RetrievedPassage[]);
    expect(verified.length).toBe(0); // Stripped!
  });

  it("synthesizes honest response when no passages meet threshold", async () => {
    const answer = await generateGroundedAnswer("How to crochet a wool sweater", []);
    expect(answer.grounding_status).toBe("no_relevant_evidence");
    expect(answer.citations.length).toBe(0);
    expect(answer.answer).toContain("No authoritative technical evidence");
  });
});
