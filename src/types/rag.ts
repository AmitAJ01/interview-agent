import { Json } from "./database";

export type KnowledgeTopic =
  | "dsa"
  | "os"
  | "dbms"
  | "networking"
  | "security"
  | "distributed_systems"
  | "system_design";

export type KnowledgeDocumentType =
  | "technical_standard"
  | "book_chapter"
  | "official_docs"
  | "engineering_blog"
  | "job_description"
  | "resume"
  | "interview_turn";

// Backwards-compatible alias
export type DocumentType = KnowledgeDocumentType;

export type SourceVerificationStatus =
  | "canonical_verified"
  | "community_curated"
  | "user_submitted"
  | "unverified";

export type SourceIngestionStatus =
  | "pending"
  | "chunked"
  | "embedded"
  | "indexed"
  | "failed"
  | "outdated";

export interface KnowledgeSource {
  id: string;
  user_id: string | null;
  is_public: boolean;
  title: string;
  publisher: string;
  canonical_url: string;
  canonicalUrl?: string;
  topic: KnowledgeTopic;
  document_type: KnowledgeDocumentType;
  documentType?: KnowledgeDocumentType;
  license_type?: string;
  license_notes?: string;
  licenseType?: string;
  verification_status?: SourceVerificationStatus;
  status?: SourceIngestionStatus;
  version?: string;
  content_hash?: string;
  metadata?: Record<string, Json>;
  last_indexed_at?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at?: string;
  chunks_count?: number;
  chunk_count?: number;
}

export interface KnowledgeDocument {
  id: string;
  source_id: string;
  user_id: string | null;
  is_public: boolean;
  title: string;
  section_path?: string | null;
  raw_content: string;
  content_hash: string;
  token_count: number;
  created_at: string;
}

export interface KnowledgeChunk {
  id: string;
  document_id: string;
  source_id: string;
  user_id: string | null;
  is_public: boolean;
  chunk_index: number;
  section_heading: string;
  content: string;
  token_count: number;
  content_hash: string;
  embedding?: number[];
  metadata?: Record<string, Json>;
  created_at: string;
}

export interface IngestionOptions {
  sourceId: string;
  title: string;
  rawContent: string;
  topic: KnowledgeTopic;
  documentType: KnowledgeDocumentType;
  publisher: string;
  canonicalUrl?: string;
  licenseNotes?: string;
  licenseType?: string;
  isPublic?: boolean;
  userId?: string | null;
  targetChunkTokens?: number;
  overlapTokens?: number;
}

export interface IngestionResult {
  success: boolean;
  sourceId: string;
  documentId?: string;
  chunksIndexed: number;
  contentHash: string;
  skippedUnchanged?: boolean;
  error?: string;
}

export interface RetrievalFilter {
  topic?: KnowledgeTopic;
  sourceType?: KnowledgeDocumentType;
  userId?: string | null;
  sourceIds?: string[];
  isPublicOnly?: boolean;
  activeJobId?: string;
}

export interface RetrievalQuery {
  query: string;
  filter?: RetrievalFilter;
  topK?: number;
  top_k?: number;
  similarityThreshold?: number;
  threshold?: number;
  topic?: KnowledgeTopic;
}

export interface RetrievedPassage {
  id: string;
  chunkId: string;
  chunk_id: string;
  sourceId: string;
  source_id: string;
  sourceTitle: string;
  source_title: string;
  publisher: string;
  canonicalUrl: string;
  canonical_url: string;
  topic: KnowledgeTopic;
  sectionHeading: string;
  section_heading: string;
  heading_path: string;
  content: string;
  similarity: number;
  similarity_score: number;
  rank: number;
  tokenCount?: number;
  isPublic: boolean;
  is_public: boolean;
  userId: string | null;
  user_id: string | null;
  citationLabel: string;
}

export interface RetrievalMetrics {
  latency_ms: number;
  total_candidates_evaluated: number;
  threshold_applied: number;
}

export interface RetrievalResult {
  query: string;
  hasEvidence: boolean;
  passages: RetrievedPassage[];
  notice?: string;
  executionTimeMs: number;
  metrics: RetrievalMetrics;
  provider: "pgvector" | "in_memory_fallback";
}

export type GroundingStatus =
  | "fully_grounded"
  | "partially_grounded"
  | "insufficient_evidence"
  | "model_knowledge_only"
  | "no_relevant_evidence";

export interface GroundedCitation {
  sourceId: string;
  source_id: string;
  sourceTitle: string;
  source_title: string;
  publisher?: string;
  canonicalUrl: string;
  canonical_url: string;
  sectionHeading: string;
  section_heading: string;
  heading_path?: string;
  supportingQuote: string;
  supporting_quote: string;
  quote_snippet: string;
  chunkId: string;
  chunk_id: string;
  similarity?: number;
  similarity_score?: number;
}

export interface RawCitationItem {
  source_id?: string;
  sourceId?: string;
  source_title?: string;
  sourceTitle?: string;
  section_heading?: string;
  sectionHeading?: string;
  supporting_quote?: string;
  supportingQuote?: string;
  quote_snippet?: string;
  chunk_id?: string;
  chunkId?: string;
}

export interface GroundedAnswer {
  answer: string;
  groundingStatus: GroundingStatus;
  grounding_status: GroundingStatus;
  citations: GroundedCitation[];
  missingEvidenceNote?: string;
  missing_evidence_note?: string;
  retrievedCount: number;
  confidenceScore: number;
  latency_ms: number;
  caveats?: string[];
}

export interface EvaluationQueryCase {
  query: string;
  expected_topics: KnowledgeTopic[];
  expected_sources: string[];
  is_answerable: boolean;
}

export interface EvaluationMetrics {
  totalQueries: number;
  recallAtK: number;
  precisionAtK: number;
  citationValidityRate: number;
  noEvidenceAccuracy: number;
  averageLatencyMs: number;
}
