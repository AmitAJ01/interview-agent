/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getEmbeddingProvider, cosineSimilarity } from "@/lib/rag/embeddings";
import { chunkDocument } from "@/lib/rag/ingestion";
import { CURATED_SEED_SOURCES } from "@/lib/rag/curated-sources";
import {
  RetrievalQuery,
  RetrievalResult,
  RetrievedPassage,
  KnowledgeChunk,
  KnowledgeSource,
} from "@/types/rag";

// In-memory cache for curated chunks in $0 demo/offline mode
let cachedDemoChunks: Array<
  KnowledgeChunk & { source: KnowledgeSource }
> | null = null;

async function getOrInitializeDemoChunks(): Promise<
  Array<KnowledgeChunk & { source: KnowledgeSource }>
> {
  if (cachedDemoChunks) return cachedDemoChunks;

  const provider = getEmbeddingProvider();
  const chunksList: Array<KnowledgeChunk & { source: KnowledgeSource }> = [];

  for (const seed of CURATED_SEED_SOURCES) {
    const parsed = chunkDocument(seed.rawContent, {
      targetTokens: 450,
      overlapTokens: 70,
    });

    const texts = parsed.map((p) => `${p.sectionPath}\n\n${p.content}`);
    const embeddings = await provider.embedBatch(texts);

    parsed.forEach((p, idx) => {
      chunksList.push({
        id: `demo-chunk-${seed.source.id}-${idx}`,
        document_id: `demo-doc-${seed.source.id}`,
        source_id: seed.source.id,
        user_id: null,
        is_public: true,
        chunk_index: p.chunkIndex,
        section_heading: p.sectionHeading,
        content: p.content,
        token_count: p.tokenCount,
        content_hash: p.contentHash,
        embedding: embeddings[idx],
        source: seed.source,
        created_at: new Date().toISOString(),
      });
    });
  }

  cachedDemoChunks = chunksList;
  return cachedDemoChunks;
}

/**
 * Executes permission-aware semantic retrieval against the technical knowledge base.
 * Automatically delegates to Supabase pgvector when configured, or transparently executes
 * in-memory cosine vector ranking for $0 demo mode and offline verification.
 */
export async function retrieveRelevantPassages(
  queryOptions: RetrievalQuery
): Promise<RetrievalResult> {
  const startTime = Date.now();
  const { query } = queryOptions;
  const resolvedTopK = queryOptions.top_k !== undefined ? queryOptions.top_k : (queryOptions.topK || 5);
  const resolvedThreshold = queryOptions.threshold !== undefined ? queryOptions.threshold : (queryOptions.similarityThreshold !== undefined ? queryOptions.similarityThreshold : 0.45);
  const resolvedTopic = queryOptions.topic || queryOptions.filter?.topic;
  const filter = queryOptions.filter;

  if (!query || !query.trim()) {
    return {
      query: "",
      hasEvidence: false,
      passages: [],
      notice: "Query string is empty.",
      executionTimeMs: 0,
      metrics: {
        latency_ms: 0,
        total_candidates_evaluated: 0,
        threshold_applied: resolvedThreshold,
      },
      provider: "in_memory_fallback",
    };
  }

  // 1. Generate Query Vector Embedding
  const provider = getEmbeddingProvider();
  const queryEmbedding = await provider.embedText(query);

  // 2. Resolve Authenticated User (if Supabase is live)
  let authenticatedUserId: string | null = null;
  let isDemoSession = true;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        authenticatedUserId = user.id;
        isDemoSession = false;
      }
    } catch {
      isDemoSession = true;
    }
  }

  // 3. Supabase pgvector Execution Path
  if (!isDemoSession && authenticatedUserId) {
    try {
      const supabase = await createClient();
      const { data: rpcRows, error: rpcError } = await (supabase as any).rpc(
        "match_knowledge_chunks",
        {
          query_embedding: queryEmbedding,
          match_threshold: resolvedThreshold,
          match_count: resolvedTopK * 2, // Fetch buffer for deduplication
          filter_topic: resolvedTopic || null,
          filter_source_type: filter?.sourceType || null,
          filter_user_id: authenticatedUserId,
        }
      );

      if (rpcError) {
        console.warn("pgvector RPC query error, falling back to local vector search:", rpcError);
      } else if (rpcRows && rpcRows.length > 0) {
        // Fetch source titles for matched rows
        const sourceIds = Array.from(new Set(rpcRows.map((r: { source_id: string }) => r.source_id)));
        const { data: sources } = await (supabase as any)
          .from("knowledge_sources")
          .select("id, title, publisher, canonical_url, topic, is_public")
          .in("id", sourceIds);

        const sourceMap = new Map<string, any>((sources || []).map((s: any) => [s.id, s]));

        const passages: RetrievedPassage[] = [];
        const seenHeadings = new Set<string>();

        for (const row of rpcRows) {
          const src = sourceMap.get(row.source_id);
          const headingKey = `${row.source_id}:${row.section_heading}`;
          if (seenHeadings.has(headingKey)) continue;
          seenHeadings.add(headingKey);

          const score = Number(row.similarity.toFixed(4));
          passages.push({
            id: row.id,
            chunkId: row.id,
            chunk_id: row.id,
            sourceId: row.source_id,
            source_id: row.source_id,
            sourceTitle: src?.title || row.source_id,
            source_title: src?.title || row.source_id,
            publisher: src?.publisher || "InterviewOS Knowledge Base",
            canonicalUrl: src?.canonical_url || "#",
            canonical_url: src?.canonical_url || "#",
            topic: (src?.topic || "dsa") as any,
            sectionHeading: row.section_heading,
            section_heading: row.section_heading,
            heading_path: row.section_heading,
            content: row.content,
            similarity: score,
            similarity_score: score,
            rank: passages.length + 1,
            isPublic: row.is_public,
            is_public: row.is_public,
            userId: row.user_id,
            user_id: row.user_id,
            citationLabel: `[${src?.title || row.source_id} - ${row.section_heading}]`,
          });

          if (passages.length >= resolvedTopK) break;
        }

        const executionTimeMs = Date.now() - startTime;
        return {
          query,
          hasEvidence: passages.length > 0,
          passages,
          executionTimeMs,
          metrics: {
            latency_ms: executionTimeMs,
            total_candidates_evaluated: rpcRows.length,
            threshold_applied: resolvedThreshold,
          },
          provider: "pgvector",
        };
      }
    } catch (err: unknown) {
      console.warn("Exception during pgvector retrieval, using fallback:", err);
    }
  }

  // 4. In-Memory Vector Search Fallback ($0 cost / offline mode / demo testing)
  const demoChunks = await getOrInitializeDemoChunks();

  // Filter chunks by permissions & metadata
  const candidateChunks = demoChunks.filter((chunk) => {
    // Permission: public or matching user
    if (!chunk.is_public && chunk.user_id !== authenticatedUserId) {
      return false;
    }
    // Topic filter
    if (resolvedTopic && chunk.source.topic !== resolvedTopic) {
      return false;
    }
    // Source Type filter
    if (filter?.sourceType && chunk.source.document_type !== filter.sourceType) {
      return false;
    }
    // Specific source IDs
    if (filter?.sourceIds && !filter.sourceIds.includes(chunk.source_id)) {
      return false;
    }
    return true;
  });

  // Calculate Cosine Similarity & Rank
  const scoredChunks = candidateChunks
    .map((chunk) => {
      const similarity = chunk.embedding
        ? cosineSimilarity(queryEmbedding, chunk.embedding)
        : 0;
      return { chunk, similarity };
    })
    .filter((sc) => sc.similarity >= resolvedThreshold)
    .sort((a, b) => b.similarity - a.similarity);

  // Deduplicate and assemble top passages
  const passages: RetrievedPassage[] = [];
  const seenHeadings = new Set<string>();

  for (const item of scoredChunks) {
    const headingKey = `${item.chunk.source_id}:${item.chunk.section_heading}`;
    if (seenHeadings.has(headingKey)) continue;
    seenHeadings.add(headingKey);

    const score = Number(item.similarity.toFixed(4));
    passages.push({
      id: item.chunk.id,
      chunkId: item.chunk.id,
      chunk_id: item.chunk.id,
      sourceId: item.chunk.source_id,
      source_id: item.chunk.source_id,
      sourceTitle: item.chunk.source.title,
      source_title: item.chunk.source.title,
      publisher: item.chunk.source.publisher,
      canonicalUrl: item.chunk.source.canonical_url,
      canonical_url: item.chunk.source.canonical_url,
      topic: item.chunk.source.topic,
      sectionHeading: item.chunk.section_heading,
      section_heading: item.chunk.section_heading,
      heading_path: item.chunk.section_heading,
      content: item.chunk.content,
      similarity: score,
      similarity_score: score,
      rank: passages.length + 1,
      isPublic: item.chunk.is_public,
      is_public: item.chunk.is_public,
      userId: item.chunk.user_id,
      user_id: item.chunk.user_id,
      citationLabel: `[${item.chunk.source.publisher.split("(")[0].trim()} - ${item.chunk.section_heading}]`,
    });

    if (passages.length >= resolvedTopK) break;
  }

  const executionTimeMs = Date.now() - startTime;

  return {
    query,
    hasEvidence: passages.length > 0,
    passages,
    notice:
      passages.length === 0
        ? "No sufficiently relevant technical evidence found for this query."
        : undefined,
    executionTimeMs,
    metrics: {
      latency_ms: executionTimeMs,
      total_candidates_evaluated: candidateChunks.length,
      threshold_applied: resolvedThreshold,
    },
    provider: "in_memory_fallback",
  };
}
