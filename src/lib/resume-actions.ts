"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { JobDescription, Json } from "@/types/database";
import {
  ResumeAnalysisReport,
  StoredAnalysisItem,
  ResumeRecord,
} from "@/types/resume-analysis";
import {
  validateResumeMetadata,
  extractTextFromResume,
} from "@/lib/resume-parser";
import { compareResumeWithJD, analyzeResumeLocally } from "@/lib/resume-analyzer";
import { INITIAL_MOCK_JDS } from "@/lib/mock-data";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  isDemo?: boolean;
}

const DEMO_ANALYSES_COOKIE = "interviewos_demo_analyses";

const DEFAULT_DEMO_ANALYSIS: StoredAnalysisItem = {
  id: "demo-analysis-1",
  user_id: "demo-user-id",
  resume_id: "demo-resume-1",
  job_id: "demo-jd-1",
  match_score: 82,
  job_title: "Senior Full Stack Engineer",
  job_company: "Stripe",
  resume_file_name: "Alex_Rivera_Staff_SWE_Resume.pdf",
  resume_file_size: 142000,
  created_at: new Date().toISOString(),
  matching_skills: [
    {
      skill: "TypeScript",
      evidence_quote: "Architected enterprise web apps using TypeScript, React 18, and Next.js.",
      relevance: "core",
    },
    {
      skill: "PostgreSQL",
      evidence_quote: "Designed normalized schemas, automated migrations, and optimized query plans for PostgreSQL.",
      relevance: "core",
    },
    {
      skill: "Distributed Systems",
      evidence_quote: "Led decoupling of monolithic monolith into asynchronous microservices.",
      relevance: "core",
    },
    {
      skill: "API Design",
      evidence_quote: "Authored public REST and GraphQL APIs serving 10M+ daily active requests.",
      relevance: "supporting",
    },
  ],
  missing_skills: [
    {
      skill: "Kafka / Event Streaming",
      importance: "must_have",
      note: "No explicit mention or evidence of Kafka or event streaming architectures was identified in the resume text.",
    },
    {
      skill: "PCI-DSS Compliance",
      importance: "nice_to_have",
      note: "Financial compliance frameworks like PCI-DSS were not explicitly cited.",
    },
  ],
  improvement_suggestions: [
    {
      original_bullet: "Helped with payment processing and backend API endpoints.",
      truthful_revision:
        "Engineered resilient Node.js payment endpoints handling idempotent charge requests with transactional PostgreSQL logging.",
      impact_explanation:
        "Accurately articulates technical ownership, concurrency handling, and persistence safety without inventing claims.",
    },
  ],
  generated_questions: [
    {
      question:
        "In your resume you noted designing normalized PostgreSQL schemas. How did you diagnose and mitigate lock contention during high-throughput peak bursts?",
      rationale:
        "Directly evaluates technical depth on PostgreSQL transaction isolation and locking behavior mentioned on resume.",
      topic: "PostgreSQL Concurrency",
      difficulty: "medium",
    },
    {
      question:
        "This role emphasizes event-driven architectures with streaming queues. How would you design an at-least-once message processing pipeline with idempotent consumers?",
      rationale:
        "Assesses candidate's conceptual grasp of event streaming where resume showed missing evidence.",
      topic: "Event-Driven Systems",
      difficulty: "hard",
    },
  ],
};

/**
 * Uploads a resume (PDF/DOCX), validates metadata, extracts text safely,
 * runs the server-side analysis against the selected JD, and saves records.
 */
export async function uploadAndAnalyzeResumeAction(
  formData: FormData
): Promise<ActionResult<StoredAnalysisItem>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  const file = formData.get("file") as File | null;
  const jobId = formData.get("job_id") as string | null;

  if (!file) {
    return { success: false, error: "Please select a resume file to upload." };
  }

  if (!jobId) {
    return { success: false, error: "Please select a target Job Description workspace." };
  }

  // 1. Validate file metadata
  const metaValidation = validateResumeMetadata(file.name, file.size, file.type);
  if (!metaValidation.isValid) {
    return { success: false, error: metaValidation.error };
  }

  // 2. Read file buffer
  let fileBuffer: Buffer;
  try {
    const arrayBuffer = await file.arrayBuffer();
    fileBuffer = Buffer.from(arrayBuffer);
  } catch (err: unknown) {
    return {
      success: false,
      error: `Failed to read file: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }

  // 3. Extract text
  const parseResult = await extractTextFromResume(fileBuffer, file.name);
  if (!parseResult.success || !parseResult.text) {
    return {
      success: false,
      error: parseResult.error || "Unable to read text from resume.",
    };
  }

  // 4. Handle Demo Mode
  if (isDemoSession || !isSupabaseConfigured()) {
    // Resolve target JD from demo cookie or fallback
    const demoCookie = cookieStore.get("interviewos_demo_jds")?.value;
    let demoJDs: JobDescription[] = INITIAL_MOCK_JDS;
    if (demoCookie) {
      try {
        demoJDs = JSON.parse(demoCookie);
      } catch {
        demoJDs = INITIAL_MOCK_JDS;
      }
    }

    const targetJD = demoJDs.find((j) => j.id === jobId) || demoJDs[0];
    if (!targetJD) {
      return { success: false, error: "Target Job Description not found." };
    }

    // Run local deterministic analyzer for $0 demo mode
    const report = analyzeResumeLocally(parseResult.text, targetJD);

    const newAnalysis: StoredAnalysisItem = {
      id: `demo-analysis-${Date.now()}`,
      user_id: "demo-user-id",
      resume_id: `demo-resume-${Date.now()}`,
      job_id: targetJD.id,
      match_score: report.match_score,
      matching_skills: report.matching_skills,
      missing_skills: report.missing_skills,
      improvement_suggestions: report.improvement_suggestions,
      generated_questions: report.generated_questions,
      created_at: new Date().toISOString(),
      job_title: targetJD.title,
      job_company: targetJD.company,
      resume_file_name: file.name,
      resume_file_size: file.size,
    };

    // Save to demo analyses cookie
    const existingDemoAnalyses = getDemoAnalysesFromCookie(cookieStore.get(DEMO_ANALYSES_COOKIE)?.value);
    const updated = [newAnalysis, ...existingDemoAnalyses].slice(0, 10);
    cookieStore.set(DEMO_ANALYSES_COOKIE, JSON.stringify(updated), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    revalidatePath("/resumes");
    revalidatePath("/dashboard");

    return {
      success: true,
      data: newAnalysis,
      isDemo: true,
    };
  }

  // 5. Authenticated Live Supabase Flow
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized. Please sign in to analyze resumes." };
  }

  // Verify that the requested JD exists and belongs to the authenticated user
  const { data: targetJD, error: jdError } = await supabase
    .from("job_descriptions")
    .select("*")
    .eq("id", jobId)
    .eq("user_id", user.id)
    .single();

  if (jdError || !targetJD) {
    return {
      success: false,
      error: "Selected Job Description workspace was not found or is not accessible.",
    };
  }

  // Upload file to private Supabase Storage
  const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${user.id}/${Date.now()}_${sanitizedFileName}`;

  try {
    const admin = createAdminClient();
    const { error: storageUploadError } = await admin.storage
      .from("resumes")
      .upload(storagePath, fileBuffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (storageUploadError) {
      console.error("Storage upload error:", storageUploadError);
      return {
        success: false,
        error: `Failed to securely store resume: ${storageUploadError.message}`,
      };
    }
  } catch (err: unknown) {
    console.error("Storage upload exception:", err);
    return {
      success: false,
      error: "Storage service unavailable. Ensure SUPABASE_SERVICE_ROLE_KEY is set.",
    };
  }

  // Insert record into public.resumes
  const { data: resumeRecord, error: resumeInsertError } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      file_name: file.name,
      storage_path: storagePath,
      file_size: file.size,
      parsed_text: parseResult.text,
    })
    .select()
    .single();

  if (resumeInsertError || !resumeRecord) {
    console.error("Resume record insert error:", resumeInsertError);
    // Compensation cleanup: remove uploaded storage file
    try {
      const admin = createAdminClient();
      await admin.storage.from("resumes").remove([storagePath]);
    } catch (cleanupErr) {
      console.warn("Failed to remove orphaned storage file:", cleanupErr);
    }
    return {
      success: false,
      error: `Failed to register resume metadata: ${resumeInsertError?.message || "Unknown error"}`,
    };
  }

  // Run AI analysis (Gemini or deterministic local fallback)
  let analysisReport: ResumeAnalysisReport;
  try {
    analysisReport = await compareResumeWithJD(
      parseResult.text,
      targetJD
    );
  } catch (aiErr: unknown) {
    console.error("Resume comparison error:", aiErr);
    // Compensation cleanup: remove resume row and storage file
    try {
      await supabase.from("resumes").delete().eq("id", resumeRecord.id).eq("user_id", user.id);
      const admin = createAdminClient();
      await admin.storage.from("resumes").remove([storagePath]);
    } catch (cleanupErr) {
      console.warn("Compensation cleanup failed after analysis exception:", cleanupErr);
    }
    return {
      success: false,
      error: "Failed to analyze resume against job description.",
    };
  }

  // Insert record into public.resume_analyses
  const { data: analysisRecord, error: analysisInsertError } = await supabase
    .from("resume_analyses")
    .insert({
      user_id: user.id,
      resume_id: resumeRecord.id,
      job_id: targetJD.id,
      match_score: analysisReport.match_score,
      matching_skills: analysisReport.matching_skills as unknown as Json,
      missing_skills: analysisReport.missing_skills as unknown as Json,
      improvement_suggestions: analysisReport.improvement_suggestions as unknown as Json,
      generated_questions: analysisReport.generated_questions as unknown as Json,
    })
    .select()
    .single();

  if (analysisInsertError || !analysisRecord) {
    console.error("Resume analysis insert error:", analysisInsertError);
    // Compensation cleanup: remove resume row and storage file
    try {
      await supabase.from("resumes").delete().eq("id", resumeRecord.id).eq("user_id", user.id);
      const admin = createAdminClient();
      await admin.storage.from("resumes").remove([storagePath]);
    } catch (cleanupErr) {
      console.warn("Compensation cleanup failed after analysis insert error:", cleanupErr);
    }
    return {
      success: false,
      error: `Failed to save analysis report: ${analysisInsertError?.message || "Unknown error"}`,
    };
  }

  revalidatePath("/resumes");
  revalidatePath("/dashboard");

  const storedItem: StoredAnalysisItem = {
    id: analysisRecord.id,
    user_id: user.id,
    resume_id: resumeRecord.id,
    job_id: targetJD.id,
    match_score: analysisRecord.match_score,
    matching_skills: analysisReport.matching_skills,
    missing_skills: analysisReport.missing_skills,
    improvement_suggestions: analysisReport.improvement_suggestions,
    generated_questions: analysisReport.generated_questions,
    created_at: analysisRecord.created_at,
    job_title: targetJD.title,
    job_company: targetJD.company,
    resume_file_name: resumeRecord.file_name,
    resume_file_size: resumeRecord.file_size,
  };

  return {
    success: true,
    data: storedItem,
    isDemo: false,
  };
}

/**
 * Retrieves past resume analyses for the authenticated user, optionally filtered by Job ID.
 */
export async function getResumeAnalysesAction(
  jobId?: string
): Promise<ActionResult<StoredAnalysisItem[]>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Supabase authenticated path
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (user && !authError) {
      let query = supabase
        .from("resume_analyses")
        .select(`
          id,
          user_id,
          resume_id,
          job_id,
          match_score,
          matching_skills,
          missing_skills,
          improvement_suggestions,
          generated_questions,
          created_at,
          resumes:resumes ( id, file_name, file_size ),
          job_descriptions:job_descriptions ( id, title, company )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (jobId) {
        query = query.eq("job_id", jobId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching analyses:", error);
        return { success: false, error: error.message };
      }

      interface JoinedAnalysisRow {
        id: string;
        user_id: string;
        resume_id: string;
        job_id: string;
        match_score: number;
        matching_skills: unknown;
        missing_skills: unknown;
        improvement_suggestions: unknown;
        generated_questions: unknown;
        created_at: string;
        resumes?: { id: string; file_name: string; file_size: number } | null;
        job_descriptions?: { id: string; title: string; company: string } | null;
      }

      const rows = (data || []) as unknown as JoinedAnalysisRow[];

      const formatted: StoredAnalysisItem[] = rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        resume_id: row.resume_id,
        job_id: row.job_id,
        match_score: row.match_score,
        matching_skills: (row.matching_skills as StoredAnalysisItem["matching_skills"]) || [],
        missing_skills: (row.missing_skills as StoredAnalysisItem["missing_skills"]) || [],
        improvement_suggestions: (row.improvement_suggestions as StoredAnalysisItem["improvement_suggestions"]) || [],
        generated_questions: (row.generated_questions as StoredAnalysisItem["generated_questions"]) || [],
        created_at: row.created_at,
        job_title: row.job_descriptions?.title,
        job_company: row.job_descriptions?.company,
        resume_file_name: row.resumes?.file_name,
        resume_file_size: row.resumes?.file_size,
      }));

      return {
        success: true,
        data: formatted,
        isDemo: false,
      };
    }
  }

  // Fallback for Demo mode
  if (isDemoSession || !isSupabaseConfigured()) {
    const demoAnalyses = getDemoAnalysesFromCookie(cookieStore.get(DEMO_ANALYSES_COOKIE)?.value);
    const filtered = jobId
      ? demoAnalyses.filter((a) => a.job_id === jobId)
      : demoAnalyses;

    return {
      success: true,
      data: filtered,
      isDemo: true,
    };
  }

  return { success: false, error: "Unauthorized. Please sign in to view resume analyses." };
}

/**
 * Deletes a resume analysis and removes the private storage file if not referenced.
 */
export async function deleteResumeAnalysisAction(
  analysisId: string
): Promise<ActionResult<{ deletedId: string }>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  if (isDemoSession || !isSupabaseConfigured()) {
    const list = getDemoAnalysesFromCookie(cookieStore.get(DEMO_ANALYSES_COOKIE)?.value);
    const updated = list.filter((a) => a.id !== analysisId);
    cookieStore.set(DEMO_ANALYSES_COOKIE, JSON.stringify(updated), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    revalidatePath("/resumes");
    return { success: true, data: { deletedId: analysisId }, isDemo: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized." };
  }

  // Fetch the analysis first to inspect resume_id
  const { data: analysis, error: fetchErr } = await supabase
    .from("resume_analyses")
    .select("id, resume_id")
    .eq("id", analysisId)
    .eq("user_id", user.id)
    .single();

  if (fetchErr || !analysis) {
    return { success: false, error: "Analysis record not found." };
  }

  // Delete analysis
  const { error: delErr } = await supabase
    .from("resume_analyses")
    .delete()
    .eq("id", analysisId)
    .eq("user_id", user.id);

  if (delErr) {
    return { success: false, error: delErr.message };
  }

  // Check if any other analysis still references this resume_id
  if (analysis.resume_id) {
    try {
      const { count } = await supabase
        .from("resume_analyses")
        .select("id", { count: "exact", head: true })
        .eq("resume_id", analysis.resume_id);

      if (count === 0) {
        // Fetch resume storage path before deleting
        const { data: resumeRow } = await supabase
          .from("resumes")
          .select("id, storage_path")
          .eq("id", analysis.resume_id)
          .eq("user_id", user.id)
          .single();

        if (resumeRow) {
          await supabase
            .from("resumes")
            .delete()
            .eq("id", resumeRow.id)
            .eq("user_id", user.id);

          if (resumeRow.storage_path) {
            const admin = createAdminClient();
            await admin.storage.from("resumes").remove([resumeRow.storage_path]);
          }
        }
      }
    } catch (cleanupErr) {
      console.warn("Non-critical error cleaning up unreferenced resume record:", cleanupErr);
    }
  }

  revalidatePath("/resumes");
  revalidatePath("/dashboard");

  return { success: true, data: { deletedId: analysisId } };
}

/**
 * Retrieves all uploaded resumes owned by the authenticated user.
 */
export async function getUserResumesAction(): Promise<ActionResult<ResumeRecord[]>> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (user && !authError) {
      const { data, error } = await supabase
        .from("resumes")
        .select("id, user_id, file_name, storage_path, file_size, parsed_text, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [], isDemo: false };
    }
  }

  return {
    success: true,
    data: [
      {
        id: "demo-resume-1",
        user_id: "demo-user-id",
        file_name: "Alex_Rivera_Staff_SWE_Resume.pdf",
        storage_path: "demo/resume.pdf",
        file_size: 142000,
        parsed_text: null,
        created_at: new Date().toISOString(),
      },
    ],
    isDemo: true,
  };
}

function getDemoAnalysesFromCookie(cookieVal?: string): StoredAnalysisItem[] {
  if (!cookieVal) return [DEFAULT_DEMO_ANALYSIS];
  try {
    const parsed = JSON.parse(cookieVal);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_DEMO_ANALYSIS];
  } catch {
    return [DEFAULT_DEMO_ANALYSIS];
  }
}
