-- Allow users to insert and manage practice questions tied to their jobs
DROP POLICY IF EXISTS "Users can insert practice questions for their jobs" ON public.practice_questions;
CREATE POLICY "Users can insert practice questions for their jobs"
    ON public.practice_questions FOR INSERT
    WITH CHECK (
        job_id IS NULL 
        OR EXISTS (
            SELECT 1 FROM public.job_descriptions jd 
            WHERE jd.id = practice_questions.job_id 
            AND jd.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete their practice questions" ON public.practice_questions;
CREATE POLICY "Users can delete their practice questions"
    ON public.practice_questions FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.job_descriptions jd 
            WHERE jd.id = practice_questions.job_id 
            AND jd.user_id = auth.uid()
        )
    );
