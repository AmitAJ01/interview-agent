-- ==============================================================================
-- Migration: 20261027000001_rag_knowledge_base.sql
-- Description: Phase 7 Production-Quality RAG Knowledge Base with pgvector
-- ==============================================================================

-- 1. Enable pgvector Extension if available
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Knowledge Sources Registry
CREATE TABLE IF NOT EXISTS public.knowledge_sources (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    title TEXT NOT NULL,
    publisher TEXT NOT NULL,
    canonical_url TEXT NOT NULL,
    topic TEXT NOT NULL,
    document_type TEXT NOT NULL,
    license_type TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'verified'
        CHECK (verification_status IN ('verified', 'review_required', 'unverified')),
    status TEXT NOT NULL DEFAULT 'approved'
        CHECK (status IN ('discovered', 'review_required', 'approved', 'indexed', 'failed', 'outdated')),
    version TEXT NOT NULL DEFAULT '1.0',
    content_hash TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    last_indexed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Knowledge Documents
CREATE TABLE IF NOT EXISTS public.knowledge_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id TEXT NOT NULL REFERENCES public.knowledge_sources(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    title TEXT NOT NULL,
    section_path TEXT,
    raw_content TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    token_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Knowledge Chunks with Vector Embeddings (768 dimensions for Gemini text-embedding-004)
CREATE TABLE IF NOT EXISTS public.knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.knowledge_documents(id) ON DELETE CASCADE,
    source_id TEXT NOT NULL REFERENCES public.knowledge_sources(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    chunk_index INTEGER NOT NULL,
    section_heading TEXT NOT NULL,
    content TEXT NOT NULL,
    token_count INTEGER NOT NULL DEFAULT 0,
    content_hash TEXT NOT NULL,
    embedding VECTOR(768),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_user_id ON public.knowledge_sources(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_topic ON public.knowledge_sources(topic);
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_is_public ON public.knowledge_sources(is_public);
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_status ON public.knowledge_sources(status);

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_source_id ON public.knowledge_documents(source_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_documents_user_id ON public.knowledge_documents(user_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_source_id ON public.knowledge_chunks(source_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_document_id ON public.knowledge_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_user_id ON public.knowledge_chunks(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_is_public ON public.knowledge_chunks(is_public);

-- HNSW Vector Index for Fast Cosine Similarity Searches
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'vector'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding_hnsw
            ON public.knowledge_chunks USING hnsw (embedding vector_cosine_ops);
    END IF;
END $$;

-- 6. Enable Row Level Security (RLS)
ALTER TABLE public.knowledge_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies: knowledge_sources
-- Public sources viewable by all authenticated users; Private sources viewable only by owner
DROP POLICY IF EXISTS "Users can read public or owned knowledge sources" ON public.knowledge_sources;
CREATE POLICY "Users can read public or owned knowledge sources"
    ON public.knowledge_sources
    FOR SELECT
    TO authenticated
    USING (is_public = TRUE OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own knowledge sources" ON public.knowledge_sources;
CREATE POLICY "Users can insert their own knowledge sources"
    ON public.knowledge_sources
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id AND is_public = FALSE);

DROP POLICY IF EXISTS "Users can update their own knowledge sources" ON public.knowledge_sources;
CREATE POLICY "Users can update their own knowledge sources"
    ON public.knowledge_sources
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id AND is_public = FALSE);

DROP POLICY IF EXISTS "Users can delete their own knowledge sources" ON public.knowledge_sources;
CREATE POLICY "Users can delete their own knowledge sources"
    ON public.knowledge_sources
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- 8. RLS Policies: knowledge_documents
DROP POLICY IF EXISTS "Users can read public or owned knowledge documents" ON public.knowledge_documents;
CREATE POLICY "Users can read public or owned knowledge documents"
    ON public.knowledge_documents
    FOR SELECT
    TO authenticated
    USING (is_public = TRUE OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own knowledge documents" ON public.knowledge_documents;
CREATE POLICY "Users can insert their own knowledge documents"
    ON public.knowledge_documents
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = user_id
        AND is_public = FALSE
        AND EXISTS (
            SELECT 1 FROM public.knowledge_sources s
            WHERE s.id = knowledge_documents.source_id
            AND s.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete their own knowledge documents" ON public.knowledge_documents;
CREATE POLICY "Users can delete their own knowledge documents"
    ON public.knowledge_documents
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- 9. RLS Policies: knowledge_chunks
DROP POLICY IF EXISTS "Users can read public or owned knowledge chunks" ON public.knowledge_chunks;
CREATE POLICY "Users can read public or owned knowledge chunks"
    ON public.knowledge_chunks
    FOR SELECT
    TO authenticated
    USING (is_public = TRUE OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own knowledge chunks" ON public.knowledge_chunks;
CREATE POLICY "Users can insert their own knowledge chunks"
    ON public.knowledge_chunks
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = user_id
        AND is_public = FALSE
        AND EXISTS (
            SELECT 1 FROM public.knowledge_sources s
            WHERE s.id = knowledge_chunks.source_id
            AND s.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete their own knowledge chunks" ON public.knowledge_chunks;
CREATE POLICY "Users can delete their own knowledge chunks"
    ON public.knowledge_chunks
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- 10. Vector Similarity Match RPC Function
CREATE OR REPLACE FUNCTION match_knowledge_chunks(
    query_embedding VECTOR(768),
    match_threshold FLOAT DEFAULT 0.5,
    match_count INT DEFAULT 5,
    filter_topic TEXT DEFAULT NULL,
    filter_source_type TEXT DEFAULT NULL,
    filter_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    source_id TEXT,
    document_id UUID,
    user_id UUID,
    is_public BOOLEAN,
    chunk_index INT,
    section_heading TEXT,
    content TEXT,
    metadata JSONB,
    similarity FLOAT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.id,
        c.source_id,
        c.document_id,
        c.user_id,
        c.is_public,
        c.chunk_index,
        c.section_heading,
        c.content,
        c.metadata,
        (1 - (c.embedding <=> query_embedding))::FLOAT AS similarity
    FROM public.knowledge_chunks c
    JOIN public.knowledge_sources s ON s.id = c.source_id
    WHERE
        c.embedding IS NOT NULL
        -- Authorization filter: must be public or owned by requesting user
        AND (
            c.is_public = TRUE
            OR (filter_user_id IS NOT NULL AND c.user_id = filter_user_id)
        )
        -- Topic filter
        AND (filter_topic IS NULL OR s.topic = filter_topic)
        -- Document type filter
        AND (filter_source_type IS NULL OR s.document_type = filter_source_type)
        -- Similarity threshold
        AND (1 - (c.embedding <=> query_embedding)) >= match_threshold
    ORDER BY c.embedding <=> query_embedding ASC
    LIMIT match_count;
END;
$$;
