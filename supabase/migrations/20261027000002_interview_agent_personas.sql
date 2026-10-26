-- ==============================================================================
-- Migration: 20261027000002_interview_agent_personas.sql
-- Description: Phase 8 - Configurable Agentic Personas & Evaluation Persistence
-- ==============================================================================

-- 1. Add interviewer_persona column to public.interview_sessions if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = 'interview_sessions' 
          AND column_name = 'interviewer_persona'
    ) THEN
        ALTER TABLE public.interview_sessions 
        ADD COLUMN interviewer_persona TEXT NOT NULL DEFAULT 'realistic_sde' 
        CHECK (interviewer_persona IN ('realistic_sde', 'friendly_mentor', 'strict_senior'));
    END IF;
END $$;

-- 2. Create index for persona queries and analytics
CREATE INDEX IF NOT EXISTS idx_interview_sessions_persona 
ON public.interview_sessions(user_id, interviewer_persona);

-- 3. Ensure turn_evaluation supports structured JSONB storage (already JSONB default '{}'::jsonb)
COMMENT ON COLUMN public.interview_turns.turn_evaluation IS 
'Stores structured turn evaluation including agent_action, action_rationale, tools_executed, and grounded_citations.';

COMMENT ON COLUMN public.interview_sessions.interviewer_persona IS 
'Selected persona for the AI interviewer: realistic_sde, friendly_mentor, or strict_senior.';
