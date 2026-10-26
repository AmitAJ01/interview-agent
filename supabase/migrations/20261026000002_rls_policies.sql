-- ==============================================================================
-- Migration: 20261026000002_rls_policies.sql
-- Description: Row Level Security (RLS) policies and security indexes
-- ==============================================================================

-- 1. Enable RLS on all user tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_reports ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. Profiles Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
    ON public.profiles
    FOR SELECT
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles
    FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ==============================================================================
-- 3. Job Descriptions Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can view their own job descriptions"
    ON public.job_descriptions
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can insert their own job descriptions"
    ON public.job_descriptions
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can update their own job descriptions"
    ON public.job_descriptions
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can delete their own job descriptions"
    ON public.job_descriptions
    FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 4. Resumes Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own resumes" ON public.resumes;
CREATE POLICY "Users can view their own resumes"
    ON public.resumes
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own resumes" ON public.resumes;
CREATE POLICY "Users can insert their own resumes"
    ON public.resumes
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own resumes" ON public.resumes;
CREATE POLICY "Users can delete their own resumes"
    ON public.resumes
    FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 5. Resume Analyses Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can view their own resume analyses"
    ON public.resume_analyses
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can insert their own resume analyses"
    ON public.resume_analyses
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can delete their own resume analyses"
    ON public.resume_analyses
    FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 6. Practice Questions Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can read practice questions" ON public.practice_questions;
CREATE POLICY "Users can read practice questions"
    ON public.practice_questions
    FOR SELECT
    USING (
        job_id IS NULL 
        OR EXISTS (
            SELECT 1 FROM public.job_descriptions jd 
            WHERE jd.id = practice_questions.job_id 
            AND jd.user_id = auth.uid()
        )
    );

-- ==============================================================================
-- 7. Practice Attempts Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can view their own practice attempts"
    ON public.practice_attempts
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can insert their own practice attempts"
    ON public.practice_attempts
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 8. Interview Sessions Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can view their own interview sessions"
    ON public.interview_sessions
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can create their own interview sessions"
    ON public.interview_sessions
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can update their own interview sessions"
    ON public.interview_sessions
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 9. Interview Turns Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view turns of their own sessions" ON public.interview_turns;
CREATE POLICY "Users can view turns of their own sessions"
    ON public.interview_turns
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_turns.session_id 
            AND s.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert turns into their own sessions" ON public.interview_turns;
CREATE POLICY "Users can insert turns into their own sessions"
    ON public.interview_turns
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_turns.session_id 
            AND s.user_id = auth.uid()
        )
    );

-- ==============================================================================
-- 10. Interview Reports Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view reports of their own sessions" ON public.interview_reports;
CREATE POLICY "Users can view reports of their own sessions"
    ON public.interview_reports
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_reports.session_id 
            AND s.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert reports for their own sessions" ON public.interview_reports;
CREATE POLICY "Users can insert reports for their own sessions"
    ON public.interview_reports
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_reports.session_id 
            AND s.user_id = auth.uid()
        )
    );

-- ==============================================================================
-- 11. Performance Indexes
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_job_descriptions_user_id ON public.job_descriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_job_descriptions_created_at ON public.job_descriptions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON public.resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_user_id ON public.resume_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_job_id ON public.resume_analyses(job_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_id ON public.practice_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_questions_job_id ON public.practice_questions(job_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user_id ON public.interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_job_id ON public.interview_sessions(job_id);
CREATE INDEX IF NOT EXISTS idx_interview_turns_session_id ON public.interview_turns(session_id);
CREATE INDEX IF NOT EXISTS idx_interview_reports_session_id ON public.interview_reports(session_id);
