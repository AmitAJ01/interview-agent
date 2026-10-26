/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import {
  KnowledgeSource,
  RetrievalFilter,
  RetrievalResult,
  GroundedAnswer,
  KnowledgeTopic,
  KnowledgeDocumentType,
  DocumentType,
} from "@/types/rag";
import {
  getCuratedKnowledgeSources,
  CURATED_SEED_SOURCES,
} from "@/lib/rag/curated-sources";
import { retrieveRelevantPassages } from "@/lib/rag/retriever";
import { generateGroundedAnswer } from "@/lib/rag/generator";
import { processDocumentIngestion, computeContentHash } from "@/lib/rag/ingestion";
import { Json } from "@/types/database";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  isDemo?: boolean;
}

const DEMO_CUSTOM_SOURCES_COOKIE = "interviewos_demo_knowledge_sources";

/**
 * Retrieves all registered knowledge sources (curated public + user private).
 */
export async function getKnowledgeSourcesAction(
  filter?: { topic?: string }
): Promise<ActionResult<KnowledgeSource[]>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // In Demo Mode / Offline
  if (isDemoSession || !isSupabaseConfigured()) {
    let list: KnowledgeSource[] = getCuratedKnowledgeSources().map((s) => ({
      ...s,
      status: "indexed" as const,
      chunk_count: 3,
    }));

    // Merge with any custom sources from demo cookie
    const customCookie = cookieStore.get(DEMO_CUSTOM_SOURCES_COOKIE)?.value;
    if (customCookie) {
      try {
        const customSources: KnowledgeSource[] = JSON.parse(customCookie);
        list = [...list, ...customSources];
      } catch {
        // Ignore cookie parsing error
      }
    }

    if (filter?.topic && filter.topic !== "all") {
      list = list.filter((s) => s.topic === filter.topic);
    }

    return {
      success: true,
      data: list,
      isDemo: true,
    };
  }

  // Supabase Mode
  const supabase = await createClient();
  await supabase.auth.getUser();

  let query = (supabase as any)
    .from("knowledge_sources")
    .select(`
      *,
      knowledge_chunks:knowledge_chunks(count)
    `)
    .order("created_at", { ascending: false });

  if (filter?.topic && filter.topic !== "all") {
    query = query.eq("topic", filter.topic);
  }

  const { data: rows, error } = await query;

  if (error) {
    console.warn("Failed to fetch knowledge sources from DB, returning curated defaults:", error);
    return {
      success: true,
      data: getCuratedKnowledgeSources().map((s) => ({
        ...s,
        status: "indexed" as const,
      })),
      isDemo: false,
    };
  }

  // If DB table is empty on first boot, auto-seed curated sources
  if (!rows || rows.length === 0) {
    try {
      await seedCuratedSourcesToDatabase();
      // Re-fetch after seeding
      const { data: seededRows } = await (supabase as any)
        .from("knowledge_sources")
        .select("*")
        .order("created_at", { ascending: true });

      if (seededRows && seededRows.length > 0) {
        return { success: true, data: seededRows as KnowledgeSource[], isDemo: false };
      }
    } catch (seedErr) {
      console.warn("Automatic database seeding skipped:", seedErr);
    }

    return {
      success: true,
      data: getCuratedKnowledgeSources().map((s) => ({
        ...s,
        status: "indexed" as const,
      })),
      isDemo: false,
    };
  }

  const mapped: KnowledgeSource[] = (rows || []).map((r: any) => ({
    id: r.id,
    user_id: r.user_id,
    is_public: r.is_public,
    title: r.title,
    publisher: r.publisher,
    canonical_url: r.canonical_url,
    topic: r.topic,
    document_type: r.document_type,
    license_type: r.license_type,
    verification_status: r.verification_status,
    status: r.status,
    version: r.version,
    content_hash: r.content_hash,
    metadata: r.metadata,
    last_indexed_at: r.last_indexed_at,
    error_message: r.error_message,
    created_at: r.created_at,
    updated_at: r.updated_at,
    chunk_count: r.knowledge_chunks?.[0]?.count || 0,
  }));

  return { success: true, data: mapped, isDemo: false };
}

export type SearchKnowledgeInput =
  | string
  | {
      query: string;
      top_k?: number;
      topK?: number;
      threshold?: number;
      similarityThreshold?: number;
      topic?: KnowledgeTopic;
      filter?: RetrievalFilter;
    };

/**
 * Searches the knowledge base using semantic vector retrieval.
 */
export async function searchKnowledgeAction(
  input: SearchKnowledgeInput,
  explicitFilter?: RetrievalFilter
): Promise<ActionResult<RetrievalResult>> {
  const queryText = typeof input === "string" ? input : input.query;
  const topK = typeof input === "object" ? (input.top_k ?? input.topK ?? 5) : 5;
  const threshold =
    typeof input === "object" ? (input.threshold ?? input.similarityThreshold ?? 0.35) : 0.35;
  const topic = typeof input === "object" ? input.topic : undefined;
  const filter = typeof input === "object" ? input.filter : explicitFilter;

  if (!queryText || !queryText.trim()) {
    return { success: false, error: "Please enter a valid search query." };
  }

  try {
    const result = await retrieveRelevantPassages({
      query: queryText.trim(),
      filter,
      topic,
      topK,
      similarityThreshold: threshold,
    });

    return { success: true, data: result };
  } catch (err: unknown) {
    console.error("Knowledge retrieval error:", err);
    return {
      success: false,
      error: `Retrieval failed: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }
}

export type AskGroundedKnowledgeInput =
  | string
  | {
      question?: string;
      query?: string;
      top_k?: number;
      topK?: number;
      threshold?: number;
      similarityThreshold?: number;
      topic?: KnowledgeTopic;
      filter?: RetrievalFilter;
    };

/**
 * Executes full RAG: Semantic retrieval + source-grounded Gemini answer synthesis.
 */
export async function askGroundedKnowledgeAction(
  input: AskGroundedKnowledgeInput,
  explicitFilter?: RetrievalFilter
): Promise<ActionResult<GroundedAnswer & { retrieval?: RetrievalResult }>> {
  const queryText = typeof input === "string" ? input : (input.question || input.query || "");
  const topK = typeof input === "object" ? (input.top_k ?? input.topK ?? 4) : 4;
  const threshold =
    typeof input === "object" ? (input.threshold ?? input.similarityThreshold ?? 0.40) : 0.40;
  const topic = typeof input === "object" ? input.topic : undefined;
  const filter = typeof input === "object" ? input.filter : explicitFilter;

  if (!queryText || !queryText.trim()) {
    return { success: false, error: "Please enter a valid question." };
  }

  try {
    const retrieval = await retrieveRelevantPassages({
      query: queryText.trim(),
      filter,
      topic,
      topK,
      similarityThreshold: threshold,
    });

    const answer = await generateGroundedAnswer(queryText.trim(), retrieval.passages);

    return {
      success: true,
      data: Object.assign(answer, { retrieval }),
    };
  } catch (err: unknown) {
    console.error("Grounded Q&A error:", err);
    return {
      success: false,
      error: `Failed to generate answer: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }
}

export interface RegisterCustomSourceInput {
  title: string;
  publisher?: string;
  canonicalUrl?: string;
  canonical_url?: string;
  topic?: KnowledgeTopic;
  documentType?: KnowledgeDocumentType;
  document_type?: KnowledgeDocumentType;
  licenseNotes?: string;
  license_notes?: string;
  content: string;
}

/**
 * Registers and indexes a user-provided or custom technical document.
 */
export async function registerCustomKnowledgeSourceAction(
  input: FormData | RegisterCustomSourceInput
): Promise<ActionResult<KnowledgeSource>> {
  let title = "";
  let rawContent = "";
  let topic: KnowledgeTopic = "system_design";
  let documentType: KnowledgeDocumentType = "official_docs";
  let publisher = "User Upload";
  let canonicalUrl = "#";
  let licenseType = "Permitted Educational Use";

  if (input instanceof FormData) {
    title = (input.get("title") as string)?.trim() || "";
    rawContent = (input.get("content") as string)?.trim() || "";
    topic = (input.get("topic") as KnowledgeTopic) || "system_design";
    documentType = (input.get("document_type") as KnowledgeDocumentType) || "official_docs";
    publisher = (input.get("publisher") as string)?.trim() || "User Upload";
    canonicalUrl = (input.get("canonical_url") as string)?.trim() || "#";
    licenseType = (input.get("license_type") as string)?.trim() || "Permitted Educational Use";
  } else {
    title = input.title?.trim() || "";
    rawContent = input.content?.trim() || "";
    topic = input.topic || "system_design";
    documentType = input.documentType || input.document_type || "official_docs";
    publisher = input.publisher?.trim() || "User Upload";
    canonicalUrl = input.canonicalUrl?.trim() || input.canonical_url?.trim() || "#";
    licenseType =
      input.licenseNotes?.trim() || input.license_notes?.trim() || "Permitted Educational Use";
  }

  if (!title || title.length < 3) {
    return { success: false, error: "Title must be at least 3 characters." };
  }
  if (!rawContent || rawContent.length < 50) {
    return { success: false, error: "Document content must be at least 50 characters." };
  }

  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Process chunking and embeddings
  let ingestion;
  try {
    ingestion = await processDocumentIngestion({
      sourceId: `user-doc-${Date.now()}`,
      title,
      rawContent,
      topic,
      documentType,
      publisher,
      canonicalUrl,
      licenseType,
    });
  } catch (err: unknown) {
    return {
      success: false,
      error: `Ingestion failed: ${err instanceof Error ? err.message : "Parsing error"}`,
    };
  }

  // Demo Mode
  if (isDemoSession || !isSupabaseConfigured()) {
    const newSource: KnowledgeSource = {
      id: `demo-source-${Date.now()}`,
      user_id: "demo-user-id",
      is_public: false,
      title,
      publisher,
      canonical_url: canonicalUrl,
      topic,
      document_type: documentType,
      license_type: licenseType,
      verification_status: "canonical_verified",
      status: "indexed",
      version: "1.0",
      content_hash: ingestion.contentHash,
      last_indexed_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      chunk_count: ingestion.chunks.length,
    };

    const existingCookie = cookieStore.get(DEMO_CUSTOM_SOURCES_COOKIE)?.value;
    let existingList: KnowledgeSource[] = [];
    if (existingCookie) {
      try {
        existingList = JSON.parse(existingCookie);
      } catch {
        existingList = [];
      }
    }

    cookieStore.set(
      DEMO_CUSTOM_SOURCES_COOKIE,
      JSON.stringify([newSource, ...existingList].slice(0, 10)),
      { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" }
    );

    revalidatePath("/knowledge");
    return { success: true, data: newSource, isDemo: true };
  }

  // Supabase Live Mode
  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    return { success: false, error: "Unauthorized. Please sign in to register documents." };
  }

  const sourceId = `usr-src-${Date.now()}`;

  // 1. Insert knowledge_sources row
  const { data: sourceRow, error: srcErr } = await (supabase as any)
    .from("knowledge_sources")
    .insert({
      id: sourceId,
      user_id: user.id,
      is_public: false,
      title,
      publisher,
      canonical_url: canonicalUrl,
      topic,
      document_type: documentType,
      license_type: licenseType,
      verification_status: "canonical_verified",
      status: "indexed",
      version: "1.0",
      content_hash: ingestion.contentHash,
      last_indexed_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (srcErr || !sourceRow) {
    console.error("Knowledge source insert error:", srcErr);
    return { success: false, error: `Failed to register source: ${srcErr?.message}` };
  }

  // 2. Insert knowledge_documents row
  const { data: docRow, error: docErr } = await (supabase as any)
    .from("knowledge_documents")
    .insert({
      source_id: sourceId,
      user_id: user.id,
      is_public: false,
      title,
      raw_content: rawContent,
      content_hash: ingestion.contentHash,
      token_count: ingestion.tokenCount,
    })
    .select()
    .single();

  if (docErr || !docRow) {
    console.error("Knowledge document insert error:", docErr);
  }

  // 3. Insert knowledge_chunks rows
  const chunksToInsert = ingestion.chunks.map((c) => ({
    document_id: docRow?.id || null,
    source_id: sourceId,
    user_id: user.id,
    is_public: false,
    chunk_index: c.chunkIndex,
    section_heading: c.sectionHeading,
    content: c.content,
    token_count: c.tokenCount,
    content_hash: c.contentHash,
    embedding: c.embedding as unknown as Json,
  }));

  const { error: chunkErr } = await (supabase as any)
    .from("knowledge_chunks")
    .insert(chunksToInsert);

  if (chunkErr) {
    console.error("Knowledge chunks insert error:", chunkErr);
  }

  revalidatePath("/knowledge");

  return {
    success: true,
    data: {
      id: sourceRow.id,
      user_id: sourceRow.user_id,
      is_public: sourceRow.is_public,
      title: sourceRow.title,
      publisher: sourceRow.publisher,
      canonical_url: sourceRow.canonical_url,
      topic: sourceRow.topic as KnowledgeTopic,
      document_type: sourceRow.document_type as DocumentType,
      license_type: sourceRow.license_type,
      verification_status: sourceRow.verification_status,
      status: sourceRow.status,
      version: sourceRow.version,
      content_hash: sourceRow.content_hash,
      last_indexed_at: sourceRow.last_indexed_at,
      created_at: sourceRow.created_at,
      updated_at: sourceRow.updated_at,
      chunk_count: ingestion.chunks.length,
    },
    isDemo: false,
  };
}

/**
 * Seeds the curated public knowledge base sources into Supabase via admin client.
 */
async function seedCuratedSourcesToDatabase(): Promise<void> {
  const admin = createAdminClient();

  for (const seed of CURATED_SEED_SOURCES) {
    const contentHash = computeContentHash(seed.rawContent);

    // Upsert source
    await (admin as any).from("knowledge_sources").upsert(
      {
        id: seed.source.id,
        user_id: null,
        is_public: true,
        title: seed.source.title,
        publisher: seed.source.publisher,
        canonical_url: seed.source.canonical_url,
        topic: seed.source.topic,
        document_type: seed.source.document_type,
        license_type: seed.source.license_type,
        verification_status: "canonical_verified",
        status: "indexed",
        version: seed.source.version,
        content_hash: contentHash,
        last_indexed_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
  }
}
