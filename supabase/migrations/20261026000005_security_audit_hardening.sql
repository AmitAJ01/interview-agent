-- ==============================================================================
-- Migration: 20261026000005_security_audit_hardening.sql
-- Description: Phase 6A security audit hardening - parent-child RLS checks
-- ==============================================================================

-- 1. Enforce Parent-Child Ownership on Resume Analyses
DROP POLICY IF EXISTS "Users can insert their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can insert their own resume analyses"
    ON public.resume_analyses
    FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.resumes r
            WHERE r.id = resume_analyses.resume_id
            AND r.user_id = auth.uid()
        )
        AND EXISTS (
            SELECT 1 FROM public.job_descriptions jd
            WHERE jd.id = resume_analyses.job_id
            AND jd.user_id = auth.uid()
        )
    );

-- 2. Enforce Parent-Child Ownership on Interview Sessions (job_id must belong to user)
DROP POLICY IF EXISTS "Users can create their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can create their own interview sessions"
    ON public.interview_sessions
    FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.job_descriptions jd
            WHERE jd.id = interview_sessions.job_id
            AND jd.user_id = auth.uid()
        )
    );

-- 3. Enforce Parent-Child Ownership on Practice Attempts (question must be accessible)
DROP POLICY IF EXISTS "Users can insert their own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can insert their own practice attempts"
    ON public.practice_attempts
    FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.practice_questions pq
            WHERE pq.id = practice_attempts.question_id
            AND (
                pq.job_id IS NULL
                OR EXISTS (
                    SELECT 1 FROM public.job_descriptions jd
                    WHERE jd.id = pq.job_id
                    AND jd.user_id = auth.uid()
                )
            )
        )
    );

-- 4. Explicit Delete Policy for Interview Reports
DROP POLICY IF EXISTS "Users can delete reports of their own sessions" ON public.interview_reports;
CREATE POLICY "Users can delete reports of their own sessions"
    ON public.interview_reports
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s
            WHERE s.id = interview_reports.session_id
            AND s.user_id = auth.uid()
        )
    );

-- 5. Explicit Delete Policy for Interview Turns
DROP POLICY IF EXISTS "Users can delete turns of their own sessions" ON public.interview_turns;
CREATE POLICY "Users can delete turns of their own sessions"
    ON public.interview_turns
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s
            WHERE s.id = interview_turns.session_id
            AND s.user_id = auth.uid()
        )
    );
