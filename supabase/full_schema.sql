-- ==============================================================================
-- InterviewOS Complete Database Schema & RLS Setup
-- Copy and paste this ENTIRE script into the Supabase SQL Editor and click 'Run'.
-- ==============================================================================

-- 1. Helper function for automatically updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. User Profiles Table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    target_role TEXT DEFAULT 'Software Engineer',
    years_of_experience INTEGER DEFAULT 0,
    preferred_tech_stack JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Trigger to auto-update profiles.updated_at
CREATE OR REPLACE TRIGGER update_profiles_modtime
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function and trigger to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '')
    )
    ON CONFLICT (id) DO UPDATE
    SET 
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
        avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
        updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind trigger to auth.users table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- 3. Job Descriptions Workspace Table
CREATE TABLE IF NOT EXISTS public.job_descriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    location TEXT DEFAULT 'Remote',
    employment_type TEXT DEFAULT 'Full-time',
    raw_text TEXT NOT NULL,
    parsed_skills JSONB DEFAULT '[]'::jsonb,
    requirements JSONB DEFAULT '[]'::jsonb,
    seniority_level TEXT DEFAULT 'Mid-Level',
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Trigger to auto-update job_descriptions.updated_at
CREATE OR REPLACE TRIGGER update_job_descriptions_modtime
    BEFORE UPDATE ON public.job_descriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 4. User Resumes Table
CREATE TABLE IF NOT EXISTS public.resumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    file_size INTEGER NOT NULL DEFAULT 0,
    parsed_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 5. Resume Analysis Table (JD vs. Resume matching)
CREATE TABLE IF NOT EXISTS public.resume_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES public.job_descriptions(id) ON DELETE CASCADE,
    match_score INTEGER NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
    matching_skills JSONB DEFAULT '[]'::jsonb,
    missing_skills JSONB DEFAULT '[]'::jsonb,
    improvement_suggestions JSONB DEFAULT '[]'::jsonb,
    generated_questions JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 6. Technical Practice Questions Table
CREATE TABLE IF NOT EXISTS public.practice_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('dsa', 'core_cs', 'sql', 'role_specific')),
    difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    test_cases JSONB DEFAULT '[]'::jsonb,
    solution_explanation TEXT,
    hints JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 7. User Practice Attempts Table
CREATE TABLE IF NOT EXISTS public.practice_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.practice_questions(id) ON DELETE CASCADE,
    code_or_answer TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'partially_passed', 'submitted')),
    ai_feedback JSONB DEFAULT '{}'::jsonb,
    score INTEGER DEFAULT 0 CHECK (score >= 0 AND score <= 100),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 8. AI Mock Interview Sessions Table
CREATE TABLE IF NOT EXISTS public.interview_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES public.job_descriptions(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'planned' CHECK (stage IN ('planned', 'in_progress', 'completed', 'cancelled')),
    interview_type TEXT NOT NULL DEFAULT 'mixed' CHECK (interview_type IN ('behavioral', 'technical', 'system_design', 'mixed')),
    target_duration_mins INTEGER DEFAULT 25,
    actual_duration_secs INTEGER DEFAULT 0,
    interview_plan JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    completed_at TIMESTAMPTZ
);

-- 9. Interview Turns / Transcript Table
CREATE TABLE IF NOT EXISTS public.interview_turns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
    turn_number INTEGER NOT NULL,
    speaker TEXT NOT NULL CHECK (speaker IN ('agent', 'candidate')),
    content TEXT NOT NULL,
    turn_evaluation JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 10. Final Interview Reports Table
CREATE TABLE IF NOT EXISTS public.interview_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
    overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
    category_scores JSONB DEFAULT '{}'::jsonb,
    strengths JSONB DEFAULT '[]'::jsonb,
    improvement_areas JSONB DEFAULT '[]'::jsonb,
    executive_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ==============================================================================
-- 11. Enable Row Level Security (RLS) on all tables
-- ==============================================================================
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
-- 12. Profiles RLS Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ==============================================================================
-- 13. Job Descriptions RLS Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can view their own job descriptions"
    ON public.job_descriptions FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can insert their own job descriptions"
    ON public.job_descriptions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can update their own job descriptions"
    ON public.job_descriptions FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own job descriptions" ON public.job_descriptions;
CREATE POLICY "Users can delete their own job descriptions"
    ON public.job_descriptions FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 14. Resumes RLS Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own resumes" ON public.resumes;
CREATE POLICY "Users can view their own resumes"
    ON public.resumes FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own resumes" ON public.resumes;
CREATE POLICY "Users can insert their own resumes"
    ON public.resumes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own resumes" ON public.resumes;
CREATE POLICY "Users can delete their own resumes"
    ON public.resumes FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 15. Resume Analyses RLS Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can view their own resume analyses"
    ON public.resume_analyses FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can insert their own resume analyses"
    ON public.resume_analyses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can delete their own resume analyses"
    ON public.resume_analyses FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 16. Practice Questions Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can read practice questions" ON public.practice_questions;
CREATE POLICY "Users can read practice questions"
    ON public.practice_questions FOR SELECT
    USING (
        job_id IS NULL 
        OR EXISTS (
            SELECT 1 FROM public.job_descriptions jd 
            WHERE jd.id = practice_questions.job_id 
            AND jd.user_id = auth.uid()
        )
    );

-- ==============================================================================
-- 17. Practice Attempts Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can view their own practice attempts"
    ON public.practice_attempts FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can insert their own practice attempts"
    ON public.practice_attempts FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 18. Interview Sessions Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can view their own interview sessions"
    ON public.interview_sessions FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can create their own interview sessions"
    ON public.interview_sessions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can update their own interview sessions"
    ON public.interview_sessions FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 19. Interview Turns Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view turns of their own sessions" ON public.interview_turns;
CREATE POLICY "Users can view turns of their own sessions"
    ON public.interview_turns FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_turns.session_id 
            AND s.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert turns into their own sessions" ON public.interview_turns;
CREATE POLICY "Users can insert turns into their own sessions"
    ON public.interview_turns FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_turns.session_id 
            AND s.user_id = auth.uid()
        )
    );

-- ==============================================================================
-- 20. Interview Reports Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view reports of their own sessions" ON public.interview_reports;
CREATE POLICY "Users can view reports of their own sessions"
    ON public.interview_reports FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_reports.session_id 
            AND s.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert reports for their own sessions" ON public.interview_reports;
CREATE POLICY "Users can insert reports for their own sessions"
    ON public.interview_reports FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s 
            WHERE s.id = interview_reports.session_id 
            AND s.user_id = auth.uid()
        )
    );

-- ==============================================================================
-- 21. Performance Indexes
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
