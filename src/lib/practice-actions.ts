"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { JobDescription, Json } from "@/types/database";
import {
  PracticeQuestion,
  PracticeAttemptRecord,
  PracticeAnalytics,
  PracticeFilter,
  SubmitAttemptInput,
  GenerateQuestionInput,
  QuestionCategory,
  QuestionDifficulty,
  QuestionType,
  TestCase,
  CategoryPerformance,
} from "@/types/practice";
import { DETERMINISTIC_QUESTION_BANK } from "@/lib/practice-bank";
import { generatePracticeQuestion } from "@/lib/practice-generator";
import { evaluatePracticeAttempt } from "@/lib/practice-scoring";
import { INITIAL_MOCK_JDS } from "@/lib/mock-data";
import { submitAttemptSchema, generateQuestionSchema } from "@/lib/validation";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  isDemo?: boolean;
}

const DEMO_ATTEMPTS_COOKIE = "interviewos_demo_attempts";
const DEMO_CUSTOM_QUESTIONS_COOKIE = "interviewos_demo_questions";

interface StoredHintData {
  hints?: string[];
  _type?: QuestionType;
  _mcq_options?: PracticeQuestion["mcq_options"];
  _correct_answer?: string;
}

interface StoredTestCaseData {
  test_cases?: TestCase[];
  _constraints?: string[];
  _examples?: PracticeQuestion["examples"];
  _starter_code?: Record<string, string>;
}

function mapDbQuestionRowToPracticeQuestion(row: {
  id: string;
  job_id: string | null;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  title: string;
  prompt: string;
  test_cases: unknown;
  hints: unknown;
  solution_explanation?: string | null;
  created_at: string;
}): PracticeQuestion {
  const hintData = (row.hints as unknown as StoredHintData) || {};
  const testCaseData = (row.test_cases as unknown as StoredTestCaseData) || {};

  return {
    id: row.id,
    job_id: row.job_id,
    category: row.category,
    difficulty: row.difficulty,
    question_type: hintData._type || "coding",
    title: row.title,
    prompt: row.prompt,
    constraints: testCaseData._constraints || [],
    examples: testCaseData._examples || [],
    starter_code: testCaseData._starter_code,
    test_cases: Array.isArray(row.test_cases)
      ? (row.test_cases as unknown as TestCase[])
      : testCaseData.test_cases || [],
    mcq_options: hintData._mcq_options,
    correct_answer: hintData._correct_answer,
    hints: Array.isArray(row.hints) ? (row.hints as unknown as string[]) : hintData.hints || [],
    solution_explanation: row.solution_explanation || "",
    tags: [row.category, row.difficulty],
    created_at: row.created_at,
    is_ai_generated: Boolean(row.job_id),
    source_label: row.job_id ? "AI Calibrated for Job Workspace" : "Universal Practice Problem",
  };
}

/**
 * Loads practice questions available for a target JD workspace,
 * merged with relevant deterministic bank problems and decorated with user attempts.
 */
export async function getPracticeQuestionsAction(
  jobId: string,
  filter?: PracticeFilter
): Promise<ActionResult<PracticeQuestion[]>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Demo / Offline Mode
  if (isDemoSession || !isSupabaseConfigured()) {
    const customQuestions = getDemoQuestionsFromCookie(cookieStore.get(DEMO_CUSTOM_QUESTIONS_COOKIE)?.value);
    const attempts = getDemoAttemptsFromCookie(cookieStore.get(DEMO_ATTEMPTS_COOKIE)?.value);

    // Filter questions by job (or null for universal bank questions)
    let questions = [...customQuestions.filter((q) => !q.job_id || q.job_id === jobId), ...DETERMINISTIC_QUESTION_BANK];

    // Deduplicate by title
    const seen = new Set<string>();
    questions = questions.filter((q) => {
      if (seen.has(q.title)) return false;
      seen.add(q.title);
      return true;
    });

    // Decorate with attempts
    const decorated = questions.map((q) => {
      const matchAttempt = attempts.find((a) => a.question_id === q.id);
      return {
        ...q,
        last_attempt: matchAttempt
          ? {
              status: matchAttempt.status,
              score: matchAttempt.score,
              created_at: matchAttempt.created_at,
            }
          : undefined,
      };
    });

    return {
      success: true,
      data: applyFilter(decorated, filter),
      isDemo: true,
    };
  }

  // Authenticated Supabase Mode
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized. Please sign in to view practice questions." };
  }

  // Verify JD ownership
  const { data: targetJD } = await supabase
    .from("job_descriptions")
    .select("id")
    .eq("id", jobId)
    .eq("user_id", user.id)
    .single();

  if (!targetJD) {
    return { success: false, error: "Target Job Workspace not found or unauthorized." };
  }

  // Fetch saved questions for this job and universal questions
  const { data: dbQuestions, error: qError } = await supabase
    .from("practice_questions")
    .select("*")
    .or(`job_id.eq.${jobId},job_id.is.null`)
    .order("created_at", { ascending: false });

  if (qError) {
    console.error("Error fetching practice questions:", qError);
  }

  // Fetch user attempts
  const { data: userAttempts } = await supabase
    .from("practice_attempts")
    .select("question_id, status, score, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // Map db rows to typed PracticeQuestion
  const mappedDbQuestions: PracticeQuestion[] = (dbQuestions || []).map(mapDbQuestionRowToPracticeQuestion);

  // Merge with deterministic question bank
  let combined = [...mappedDbQuestions, ...DETERMINISTIC_QUESTION_BANK];
  const seenTitles = new Set<string>();
  combined = combined.filter((q) => {
    if (seenTitles.has(q.title)) return false;
    seenTitles.add(q.title);
    return true;
  });

  // Attach latest user attempt
  const decorated = combined.map((q) => {
    const attempt = userAttempts?.find((a) => a.question_id === q.id);
    return {
      ...q,
      last_attempt: attempt
        ? {
            status: attempt.status,
            score: attempt.score,
            created_at: attempt.created_at,
          }
        : undefined,
    };
  });

  return {
    success: true,
    data: applyFilter(decorated, filter),
    isDemo: false,
  };
}

/**
 * Generates and saves a new JD-calibrated technical question.
 */
export async function generateQuestionForJobAction(
  rawInput: GenerateQuestionInput
): Promise<ActionResult<PracticeQuestion>> {
  const parsed = generateQuestionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Invalid input parameters." };
  }
  const input = parsed.data;

  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Demo Mode
  if (isDemoSession || !isSupabaseConfigured()) {
    const demoCookie = cookieStore.get("interviewos_demo_jds")?.value;
    let demoJDs: JobDescription[] = INITIAL_MOCK_JDS;
    if (demoCookie) {
      try {
        demoJDs = JSON.parse(demoCookie);
      } catch {
        demoJDs = INITIAL_MOCK_JDS;
      }
    }

    const jd = demoJDs.find((j) => j.id === input.job_id) || demoJDs[0];
    const generated = await generatePracticeQuestion(jd, input);

    // Save to demo custom questions cookie
    const existing = getDemoQuestionsFromCookie(cookieStore.get(DEMO_CUSTOM_QUESTIONS_COOKIE)?.value);
    const updated = [generated, ...existing].slice(0, 20);
    cookieStore.set(DEMO_CUSTOM_QUESTIONS_COOKIE, JSON.stringify(updated), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    revalidatePath("/practice");
    return { success: true, data: generated, isDemo: true };
  }

  // Supabase Mode
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized." };
  }

  const { data: targetJD, error: jdErr } = await supabase
    .from("job_descriptions")
    .select("*")
    .eq("id", input.job_id)
    .eq("user_id", user.id)
    .single();

  if (jdErr || !targetJD) {
    return { success: false, error: "Target Job Workspace not found or unauthorized." };
  }

  // Generate question
  const generated = await generatePracticeQuestion(targetJD, input);

  // Store in database using admin client for reliable insertion
  try {
    const admin = createAdminClient();
    const { data: inserted, error: insErr } = await admin
      .from("practice_questions")
      .insert({
        job_id: targetJD.id,
        category: generated.category,
        difficulty: generated.difficulty,
        title: generated.title,
        prompt: generated.prompt,
        test_cases: {
          test_cases: generated.test_cases,
          _constraints: generated.constraints,
          _examples: generated.examples,
          _starter_code: generated.starter_code,
        } as unknown as Json,
        solution_explanation: generated.solution_explanation,
        hints: {
          hints: generated.hints,
          _type: generated.question_type,
          _mcq_options: generated.mcq_options,
          _correct_answer: generated.correct_answer,
        } as unknown as Json,
      })
      .select()
      .single();

    if (insErr || !inserted) {
      console.warn("Could not insert practice question row:", insErr);
      return { success: true, data: generated, isDemo: false };
    }

    revalidatePath("/practice");
    return {
      success: true,
      data: {
        ...generated,
        id: inserted.id,
      },
      isDemo: false,
    };
  } catch (err: unknown) {
    console.warn("Storage insertion error, returning generated question:", err);
    return { success: true, data: generated, isDemo: false };
  }
}

/**
 * Evaluates and submits an attempt for a practice question.
 */
export async function submitPracticeAttemptAction(
  input: SubmitAttemptInput,
  question?: PracticeQuestion
): Promise<ActionResult<PracticeAttemptRecord>> {
  const parseResult = submitAttemptSchema.safeParse(input);
  if (!parseResult.success) {
    return {
      success: false,
      error: parseResult.error.issues[0]?.message || "Invalid attempt input.",
    };
  }
  const validatedInput = parseResult.data;

  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Resolve canonical question authoritatively
  let canonicalQuestion: PracticeQuestion | undefined;

  // 1. Check deterministic bank
  const bankMatch = DETERMINISTIC_QUESTION_BANK.find(
    (q) => q.id === validatedInput.question_id || (question && q.id === question.id)
  );
  if (bankMatch) {
    canonicalQuestion = {
      ...bankMatch,
      job_id: question?.job_id || bankMatch.job_id,
    };
  }

  // Demo Mode
  if (isDemoSession || !isSupabaseConfigured()) {
    if (!canonicalQuestion) {
      const customQuestions = getDemoQuestionsFromCookie(
        cookieStore.get(DEMO_CUSTOM_QUESTIONS_COOKIE)?.value
      );
      canonicalQuestion =
        customQuestions.find((q) => q.id === validatedInput.question_id) || question;
    }

    if (!canonicalQuestion) {
      return { success: false, error: "Question not found for attempt evaluation." };
    }

    const evalResult = evaluatePracticeAttempt(canonicalQuestion, validatedInput);

    const newAttempt: PracticeAttemptRecord = {
      id: `demo-att-${Date.now()}`,
      user_id: "demo-user-id",
      question_id: canonicalQuestion.id,
      code_or_answer: validatedInput.code_or_answer,
      status: evalResult.status,
      score: evalResult.score,
      ai_feedback: evalResult.feedback,
      created_at: new Date().toISOString(),
      question: canonicalQuestion,
    };

    const existingAttempts = getDemoAttemptsFromCookie(
      cookieStore.get(DEMO_ATTEMPTS_COOKIE)?.value
    );
    const updated = [
      newAttempt,
      ...existingAttempts.filter((a) => a.question_id !== canonicalQuestion!.id),
    ].slice(0, 30);
    cookieStore.set(DEMO_ATTEMPTS_COOKIE, JSON.stringify(updated), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    revalidatePath("/practice");
    revalidatePath("/dashboard");

    return {
      success: true,
      data: newAttempt,
      isDemo: true,
    };
  }

  // Supabase Mode
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized. Please sign in to submit attempts." };
  }

  let resolvedQuestionId = validatedInput.question_id;

  if (canonicalQuestion && canonicalQuestion.id.startsWith("bank-")) {
    let targetJobId = canonicalQuestion.job_id;
    if (targetJobId) {
      const { data: userJob } = await supabase
        .from("job_descriptions")
        .select("id")
        .eq("id", targetJobId)
        .eq("user_id", user.id)
        .single();
      if (!userJob) {
        return { success: false, error: "Unauthorized job description for question bank sync." };
      }
    } else {
      const { data: recentJob } = await supabase
        .from("job_descriptions")
        .select("id")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .single();
      if (recentJob) {
        targetJobId = recentJob.id;
      } else {
        return {
          success: false,
          error: "Please create a Job Description workspace before saving practice attempts.",
        };
      }
    }

    // Check if bank question was already synced to practice_questions for this job
    const { data: existingQ } = await supabase
      .from("practice_questions")
      .select("id")
      .eq("job_id", targetJobId)
      .eq("title", canonicalQuestion.title)
      .limit(1)
      .single();

    if (existingQ?.id) {
      resolvedQuestionId = existingQ.id;
    } else {
      try {
        const admin = createAdminClient();
        const { data: dbQ, error: syncError } = await admin
          .from("practice_questions")
          .insert({
            job_id: targetJobId,
            category: canonicalQuestion.category,
            difficulty: canonicalQuestion.difficulty,
            title: canonicalQuestion.title,
            prompt: canonicalQuestion.prompt,
            test_cases: {
              test_cases: canonicalQuestion.test_cases,
              _constraints: canonicalQuestion.constraints,
              _examples: canonicalQuestion.examples,
              _starter_code: canonicalQuestion.starter_code,
            } as unknown as Json,
            solution_explanation: canonicalQuestion.solution_explanation,
            hints: {
              hints: canonicalQuestion.hints,
              _type: canonicalQuestion.question_type,
              _mcq_options: canonicalQuestion.mcq_options,
              _correct_answer: canonicalQuestion.correct_answer,
            } as unknown as Json,
          })
          .select("id")
          .single();

        if (syncError || !dbQ) {
          console.error("Could not sync bank question before attempt:", syncError);
          return { success: false, error: "Failed to prepare question for attempt submission." };
        }
        resolvedQuestionId = dbQ.id;
      } catch (e) {
        console.warn("Could not sync bank question before attempt:", e);
        return { success: false, error: "Failed to sync question to database." };
      }
    }
  } else {
    // Look up question in DB
    const { data: dbQ, error: dbQErr } = await supabase
      .from("practice_questions")
      .select("*")
      .eq("id", validatedInput.question_id)
      .single();

    if (dbQErr || !dbQ) {
      return { success: false, error: "Question not found." };
    }

    // Verify parent JD ownership
    if (dbQ.job_id) {
      const { data: userJob } = await supabase
        .from("job_descriptions")
        .select("id")
        .eq("id", dbQ.job_id)
        .eq("user_id", user.id)
        .single();

      if (!userJob) {
        return {
          success: false,
          error: "Unauthorized. You do not own the workspace associated with this question.",
        };
      }
    }

    canonicalQuestion = mapDbQuestionRowToPracticeQuestion(dbQ);
  }

  // Authoritatively evaluate against canonical question
  const evalResult = evaluatePracticeAttempt(canonicalQuestion, validatedInput);

  // Insert attempt
  const { data: attemptRow, error: attemptError } = await supabase
    .from("practice_attempts")
    .insert({
      user_id: user.id,
      question_id: resolvedQuestionId,
      code_or_answer: validatedInput.code_or_answer,
      status: evalResult.status,
      score: evalResult.score,
      ai_feedback: evalResult.feedback as unknown as Json,
    })
    .select()
    .single();

  if (attemptError || !attemptRow) {
    console.error("Attempt insert error:", attemptError);
    return {
      success: false,
      error: `Failed to record practice attempt: ${attemptError?.message || "Unknown error"}`,
    };
  }

  revalidatePath("/practice");
  revalidatePath("/dashboard");

  return {
    success: true,
    data: {
      id: attemptRow.id,
      user_id: attemptRow.user_id,
      question_id: attemptRow.question_id,
      code_or_answer: attemptRow.code_or_answer,
      status: attemptRow.status,
      score: attemptRow.score,
      ai_feedback: evalResult.feedback,
      created_at: attemptRow.created_at,
      question: canonicalQuestion,
    },
    isDemo: false,
  };
}

/**
 * Computes performance metrics and personalized weak area recommendations
 * based on actual user attempt records.
 */
export async function getPracticeAnalyticsAction(
  jobId?: string
): Promise<ActionResult<PracticeAnalytics>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  let attempts: PracticeAttemptRecord[] = [];

  if (isDemoSession || !isSupabaseConfigured()) {
    const rawAttempts = getDemoAttemptsFromCookie(cookieStore.get(DEMO_ATTEMPTS_COOKIE)?.value);
    attempts = jobId
      ? rawAttempts.filter((a) => !a.question?.job_id || a.question?.job_id === jobId)
      : rawAttempts;
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      interface JoinedAttemptRow {
        id: string;
        user_id: string;
        question_id: string;
        code_or_answer: string;
        status: PracticeAttemptRecord["status"];
        score: number;
        ai_feedback: unknown;
        created_at: string;
        practice_questions?: {
          category: QuestionCategory;
          difficulty: QuestionDifficulty;
          title: string;
        } | null;
      }

      const { data } = await supabase
        .from("practice_attempts")
        .select(`
          id,
          user_id,
          question_id,
          code_or_answer,
          status,
          score,
          ai_feedback,
          created_at,
          practice_questions ( category, difficulty, title )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (data) {
        const rows = data as unknown as JoinedAttemptRow[];
        attempts = rows.map((d) => ({
          id: d.id,
          user_id: d.user_id,
          question_id: d.question_id,
          code_or_answer: d.code_or_answer,
          status: d.status,
          score: d.score,
          ai_feedback: d.ai_feedback as PracticeAttemptRecord["ai_feedback"],
          created_at: d.created_at,
          question: d.practice_questions
            ? ({
                id: d.question_id,
                job_id: null,
                category: d.practice_questions.category,
                difficulty: d.practice_questions.difficulty,
                title: d.practice_questions.title,
                prompt: "",
                constraints: [],
                examples: [],
                test_cases: [],
                hints: [],
                solution_explanation: "",
                tags: [],
                created_at: d.created_at,
                is_ai_generated: false,
                question_type: "coding",
              } as PracticeQuestion)
            : undefined,
        }));
      }
    }
  }

  // Calculate stats
  const total_attempts = attempts.length;
  const passed_count = attempts.filter((a) => a.status === "passed").length;
  const average_score =
    total_attempts > 0
      ? Math.round(attempts.reduce((sum, a) => sum + (a.score || 0), 0) / total_attempts)
      : 0;

  const categories: QuestionCategory[] = ["dsa", "core_cs", "sql", "role_specific"];
  const category_breakdown: Record<QuestionCategory, CategoryPerformance> = {
    dsa: { category: "dsa", attempted: 0, passed: 0, avg_score: 0 },
    core_cs: { category: "core_cs", attempted: 0, passed: 0, avg_score: 0 },
    sql: { category: "sql", attempted: 0, passed: 0, avg_score: 0 },
    role_specific: { category: "role_specific", attempted: 0, passed: 0, avg_score: 0 },
  };

  for (const cat of categories) {
    const catAttempts = attempts.filter((a) => a.question?.category === cat);
    const catAttempted = catAttempts.length;
    const catPassed = catAttempts.filter((a) => a.status === "passed").length;
    const catAvg =
      catAttempted > 0
        ? Math.round(catAttempts.reduce((s, a) => s + (a.score || 0), 0) / catAttempted)
        : 0;

    category_breakdown[cat] = {
      category: cat,
      attempted: catAttempted,
      passed: catPassed,
      avg_score: catAvg,
    };
  }

  // Recommendations based on lowest accuracy categories
  const recommended_weak_areas: PracticeAnalytics["recommended_weak_areas"] = [];

  for (const cat of categories) {
    const perf = category_breakdown[cat];
    if (perf.attempted > 0 && perf.avg_score < 75) {
      recommended_weak_areas.push({
        category: cat,
        topic: getCategoryDisplayName(cat),
        reason: `Average score is ${perf.avg_score}% (${perf.passed}/${perf.attempted} passed). Drill recommended.`,
      });
    }
  }

  if (recommended_weak_areas.length === 0) {
    recommended_weak_areas.push({
      category: "role_specific",
      topic: "System Design & Distributed Patterns",
      reason: "High-frequency interview topic for target role seniority level.",
    });
  }

  return {
    success: true,
    data: {
      total_attempts,
      passed_count,
      average_score,
      category_breakdown,
      recommended_weak_areas,
    },
  };
}

function applyFilter(questions: PracticeQuestion[], filter?: PracticeFilter): PracticeQuestion[] {
  if (!filter) return questions;

  return questions.filter((q) => {
    if (filter.category && filter.category !== "all" && q.category !== filter.category) {
      return false;
    }
    if (filter.difficulty && filter.difficulty !== "all" && q.difficulty !== filter.difficulty) {
      return false;
    }
    if (filter.question_type && filter.question_type !== "all" && q.question_type !== filter.question_type) {
      return false;
    }
    if (filter.status === "completed" && q.last_attempt?.status !== "passed") {
      return false;
    }
    if (filter.status === "unattempted" && q.last_attempt) {
      return false;
    }
    if (filter.search) {
      const s = filter.search.toLowerCase();
      const match =
        q.title.toLowerCase().includes(s) ||
        q.prompt.toLowerCase().includes(s) ||
        q.tags.some((t) => t.toLowerCase().includes(s));
      if (!match) return false;
    }
    return true;
  });
}

function getDemoAttemptsFromCookie(cookieVal?: string): PracticeAttemptRecord[] {
  if (!cookieVal) return [];
  try {
    const parsed = JSON.parse(cookieVal);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getDemoQuestionsFromCookie(cookieVal?: string): PracticeQuestion[] {
  if (!cookieVal) return [];
  try {
    const parsed = JSON.parse(cookieVal);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getCategoryDisplayName(cat: QuestionCategory): string {
  switch (cat) {
    case "dsa":
      return "Data Structures & Algorithms";
    case "core_cs":
      return "Core CS (OS, DBMS, Networks)";
    case "sql":
      return "SQL & Relational Databases";
    case "role_specific":
      return "Role-Specific Systems Architecture";
  }
}
