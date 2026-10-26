import { isGeminiConfigured } from "@/lib/env";

export interface EmbeddingProvider {
  id: string;
  dimension: number;
  embedText(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

export const EMBEDDING_DIMENSION = 768; // Gemini text-embedding-004 standard dimension

/**
 * Calculates the cosine similarity between two normalized or arbitrary vectors.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/**
 * Normalizes a vector to unit length (L2 norm = 1.0).
 */
export function normalizeVector(vec: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

/**
 * Deterministic Embedding Provider
 * Generates reproducible, unit-normalized 768-dimensional vectors using semantic token projections.
 * Enables $0 zero-cost offline testing, CI/CD verification, and quota resilience while preserving
 * genuine cosine similarity properties between related technical concepts.
 */
export class DeterministicEmbeddingProvider implements EmbeddingProvider {
  public readonly id = "deterministic-semantic-v1";
  public readonly dimension = EMBEDDING_DIMENSION;

  public async embedText(text: string): Promise<number[]> {
    return this.generateVector(text);
  }

  public async generateEmbedding(text: string): Promise<number[]> {
    return this.generateVector(text);
  }

  public async embedBatch(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.generateVector(t));
  }

  private generateVector(text: string): number[] {
    const vector = new Array<number>(this.dimension).fill(0);
    const clean = text.toLowerCase().replace(/[^a-z0-9\s_-]/g, " ");
    const words = clean.split(/\s+/).filter((w) => w.length > 1);

    if (words.length === 0) {
      vector[0] = 1;
      return vector;
    }

    // Semantic domain cluster affinities
    const DOMAIN_CLUSTERS: Record<string, number[]> = {
      dsa: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
      os: [110, 111, 112, 113, 114, 115, 116, 117, 118, 119],
      dbms: [210, 211, 212, 213, 214, 215, 216, 217, 218, 219],
      networking: [310, 311, 312, 313, 314, 315, 316, 317, 318, 319],
      security: [410, 411, 412, 413, 414, 415, 416, 417, 418, 419],
      distributed_systems: [510, 511, 512, 513, 514, 515, 516, 517, 518, 519],
      system_design: [610, 611, 612, 613, 614, 615, 616, 617, 618, 619],
    };

    const KEYWORD_MAP: Record<string, string> = {
      // DSA
      algorithm: "dsa", dijkstra: "dsa", bellman: "dsa", graph: "dsa", tree: "dsa",
      heap: "dsa", hash: "dsa", sort: "dsa", search: "dsa", binary: "dsa",
      // OS
      process: "os", thread: "os", concurrency: "os", mutex: "os", semaphore: "os",
      deadlock: "os", virtual: "os", memory: "os", scheduling: "os", kernel: "os", ostep: "os",
      // DBMS
      postgres: "dbms", postgresql: "dbms", database: "dbms", dbms: "dbms", mvcc: "dbms",
      transaction: "dbms", acid: "dbms", isolation: "dbms", snapshot: "dbms", btree: "dbms",
      // Networking
      network: "networking", tcp: "networking", ip: "networking", handshake: "networking",
      http: "networking", tls: "networking", socket: "networking", syn: "networking", ack: "networking",
      // Security
      security: "security", owasp: "security", injection: "security", xss: "security",
      csrf: "security", ssrf: "security", authentication: "security", vulnerability: "security",
      // Distributed
      kafka: "distributed_systems", partition: "distributed_systems", consumer: "distributed_systems",
      broker: "distributed_systems", topic: "distributed_systems", rebalancing: "distributed_systems",
      lag: "distributed_systems", distributed: "distributed_systems",
      // System Design
      cache: "system_design", caching: "system_design", invalidation: "system_design",
      dual_write: "system_design", sre: "system_design", latency: "system_design",
      slo: "system_design", reliability: "system_design",
    };

    // Apply domain cluster boosts
    for (const w of words) {
      const domain = KEYWORD_MAP[w];
      if (domain && DOMAIN_CLUSTERS[domain]) {
        for (const bucket of DOMAIN_CLUSTERS[domain]) {
          vector[bucket] += 2.5;
        }
      }
    }

    // Hash individual words, bigrams, and trigrams into 768 dimensions
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const h1 = Math.abs(this.hashString(word));
      const idx1 = h1 % this.dimension;
      vector[idx1] += word.length > 3 ? 2.0 : 1.0;

      // Character trigrams
      for (let j = 0; j <= word.length - 3; j++) {
        const tri = word.slice(j, j + 3);
        const hTri = Math.abs(this.hashString(tri));
        const idxTri = hTri % this.dimension;
        vector[idxTri] += 0.5;
      }

      // Word bigrams
      if (i < words.length - 1) {
        const bigram = `${word}_${words[i + 1]}`;
        const hBi = Math.abs(this.hashString(bigram));
        const idxBi = hBi % this.dimension;
        vector[idxBi] += 3.0;
      }
    }

    return normalizeVector(vector);
  }

  private hashString(str: string): number {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 33) ^ str.charCodeAt(i);
    }
    return hash;
  }
}

/**
 * Gemini Embedding Provider
 * Interfaces with Google Gemini text-embedding-004 API (768 dimensions).
 */
export class GeminiEmbeddingProvider implements EmbeddingProvider {
  public readonly id = "gemini-text-embedding-004";
  public readonly dimension = EMBEDDING_DIMENSION;

  private apiKey: string;
  private endpoint: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.GEMINI_API_KEY || "";
    this.endpoint = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${this.apiKey}`;
  }

  public async embedText(text: string): Promise<number[]> {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }

    const trimmed = text.slice(0, 8000); // text-embedding-004 supports up to 2048 tokens
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "models/text-embedding-004",
        content: { parts: [{ text: trimmed }] },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini Embedding API failed (${response.status}): ${errBody}`);
    }

    const data = await response.json();
    const values = data.embedding?.values;

    if (!Array.isArray(values) || values.length !== this.dimension) {
      throw new Error(
        `Gemini returned unexpected embedding format: expected ${this.dimension} dimensions, received ${values?.length}`
      );
    }

    return normalizeVector(values);
  }

  public async embedBatch(texts: string[]): Promise<number[][]> {
    const results: number[][] = [];
    const batchSize = 8; // Conservative batching to avoid free-tier rate limits

    for (let i = 0; i < texts.length; i += batchSize) {
      const chunk = texts.slice(i, i + batchSize);
      const chunkPromises = chunk.map((t) => this.embedText(t));
      const chunkEmbeddings = await Promise.all(chunkPromises);
      results.push(...chunkEmbeddings);

      if (i + batchSize < texts.length) {
        // Polite delay between batches
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    return results;
  }
}

/**
 * Returns the active embedding provider based on environment configuration.
 * Selects GeminiEmbeddingProvider when GEMINI_API_KEY is present;
 * otherwise gracefully falls back to DeterministicEmbeddingProvider ($0 free tier).
 */
export function getEmbeddingProvider(): EmbeddingProvider {
  if (isGeminiConfigured()) {
    return new GeminiEmbeddingProvider();
  }
  return new DeterministicEmbeddingProvider();
}
