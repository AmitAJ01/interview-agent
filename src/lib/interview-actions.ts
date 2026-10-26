"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { JobDescription, Json } from "@/types/database";
import {
  InterviewSessionRecord,
  InterviewTurnRecord,
  InterviewReportRecord,
  CreateInterviewSessionInput,
  SubmitTurnInput,
  InterviewPlan,
} from "@/types/interview";
import {
  buildInterviewPlan,
  generateOpeningQuestion,
  processNextTurn,
} from "@/lib/interview-engine";
import { retrieveRelevantPassages } from "@/lib/rag/retriever";
import { synthesizeFinalReport } from "@/lib/interview-evaluator";
import { INITIAL_MOCK_JDS } from "@/lib/mock-data";
import { createInterviewSessionSchema, submitTurnSchema } from "@/lib/validation";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  isDemo?: boolean;
}

const DEMO_SESSIONS_COOKIE = "interviewos_demo_interviews";

/**
 * Creates and initializes a new stateful AI mock interview session.
 */
export async function createInterviewSessionAction(
  rawInput: CreateInterviewSessionInput
): Promise<ActionResult<InterviewSessionRecord>> {
  const parsed = createInterviewSessionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid interview session parameters.",
    };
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

    const targetJD = demoJDs.find((j) => j.id === input.job_id) || demoJDs[0];
    const plan = buildInterviewPlan(targetJD, input);
    const openingQuestion = generateOpeningQuestion(plan, targetJD);

    const sessionId = `demo-session-${Date.now()}`;
    const initialTurn: InterviewTurnRecord = {
      id: `demo-turn-1`,
      session_id: sessionId,
      turn_number: 1,
      speaker: "agent",
      content: openingQuestion,
      turn_evaluation: null,
      created_at: new Date().toISOString(),
    };

    const newSession: InterviewSessionRecord = {
      id: sessionId,
      user_id: "demo-user-id",
      job_id: targetJD.id,
      stage: "in_progress",
      interview_type: input.interview_type,
      target_duration_mins: input.target_duration_mins,
      actual_duration_secs: 0,
      interview_plan: plan,
      created_at: new Date().toISOString(),
      completed_at: null,
      job_title: targetJD.title,
      job_company: targetJD.company,
      turns: [initialTurn],
      report: null,
    };

    const existingSessions = getDemoSessionsFromCookie(cookieStore.get(DEMO_SESSIONS_COOKIE)?.value);
    cookieStore.set(DEMO_SESSIONS_COOKIE, JSON.stringify([newSession, ...existingSessions].slice(0, 10)), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    revalidatePath("/interviews");
    return { success: true, data: newSession, isDemo: true };
  }

  // Supabase Mode
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized. Please sign in to launch an interview session." };
  }

  // Verify JD ownership
  const { data: targetJD, error: jdErr } = await supabase
    .from("job_descriptions")
    .select("*")
    .eq("id", input.job_id)
    .eq("user_id", user.id)
    .single();

  if (jdErr || !targetJD) {
    return { success: false, error: "Selected Job Workspace not found or unauthorized." };
  }

  // Optionally verify resume analysis
  let resumeContext: string | undefined;
  if (input.resume_analysis_id) {
    const { data: analysis } = await supabase
      .from("resume_analyses")
      .select("matching_skills, missing_skills")
      .eq("id", input.resume_analysis_id)
      .eq("user_id", user.id)
      .single();

    if (analysis) {
      resumeContext = `Verified matching skills: ${JSON.stringify(analysis.matching_skills)}. Missing requirements: ${JSON.stringify(analysis.missing_skills)}.`;
    }
  }

  const plan = buildInterviewPlan(targetJD, input);
  const openingContent = generateOpeningQuestion(plan, targetJD, resumeContext);

  // Insert session into public.interview_sessions
  const { data: sessionRow, error: sessionErr } = await supabase
    .from("interview_sessions")
    .insert({
      user_id: user.id,
      job_id: targetJD.id,
      stage: "in_progress",
      interview_type: input.interview_type,
      target_duration_mins: input.target_duration_mins,
      actual_duration_secs: 0,
      interview_plan: plan as unknown as Json,
    })
    .select()
    .single();

  if (sessionErr || !sessionRow) {
    console.error("Session creation error:", sessionErr);
    return { success: false, error: `Failed to create session: ${sessionErr?.message || "Unknown error"}` };
  }

  // Insert Turn 1 (Agent Opening Question)
  const { data: turnRow, error: turnErr } = await supabase
    .from("interview_turns")
    .insert({
      session_id: sessionRow.id,
      turn_number: 1,
      speaker: "agent",
      content: openingContent,
      turn_evaluation: null,
    })
    .select()
    .single();

  if (turnErr || !turnRow) {
    console.error("Failed to insert opening turn:", turnErr);
    await supabase.from("interview_sessions").delete().eq("id", sessionRow.id).eq("user_id", user.id);
    return { success: false, error: "Failed to initialize interview opening turn." };
  }

  const initialTurn: InterviewTurnRecord = {
    id: turnRow?.id || `turn-1`,
    session_id: sessionRow.id,
    turn_number: 1,
    speaker: "agent",
    content: openingContent,
    turn_evaluation: null,
    created_at: turnRow?.created_at || new Date().toISOString(),
  };

  const sessionRecord: InterviewSessionRecord = {
    id: sessionRow.id,
    user_id: sessionRow.user_id,
    job_id: sessionRow.job_id,
    stage: sessionRow.stage,
    interview_type: sessionRow.interview_type,
    target_duration_mins: sessionRow.target_duration_mins,
    actual_duration_secs: sessionRow.actual_duration_secs,
    interview_plan: plan,
    created_at: sessionRow.created_at,
    completed_at: sessionRow.completed_at,
    job_title: targetJD.title,
    job_company: targetJD.company,
    turns: [initialTurn],
    report: null,
  };

  revalidatePath("/interviews");
  revalidatePath("/dashboard");

  return { success: true, data: sessionRecord, isDemo: false };
}

/**
 * Retrieves a full interview session by ID including all turns and scorecard.
 */
export async function getInterviewSessionAction(
  sessionId: string
): Promise<ActionResult<InterviewSessionRecord>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  if (isDemoSession || !isSupabaseConfigured()) {
    const list = getDemoSessionsFromCookie(cookieStore.get(DEMO_SESSIONS_COOKIE)?.value);
    const found = list.find((s) => s.id === sessionId);
    if (!found) return { success: false, error: "Interview session not found." };
    return { success: true, data: found, isDemo: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized." };
  }

  const { data: session, error: sErr } = await supabase
    .from("interview_sessions")
    .select(`
      *,
      job_descriptions:job_descriptions ( id, title, company )
    `)
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();

  if (sErr || !session) {
    return { success: false, error: "Session not found or unauthorized." };
  }

  // Fetch turns
  const { data: turns } = await supabase
    .from("interview_turns")
    .select("*")
    .eq("session_id", sessionId)
    .order("turn_number", { ascending: true });

  // Fetch report
  const { data: report } = await supabase
    .from("interview_reports")
    .select("*")
    .eq("session_id", sessionId)
    .maybeSingle();

  interface DBReportRow {
    id: string;
    session_id: string;
    overall_score: number;
    category_scores: InterviewReportRecord["category_scores"];
    strengths: string[];
    improvement_areas: string[];
    executive_summary: string;
    created_at: string;
  }

  interface DBSessionJoinedRow {
    id: string;
    user_id: string;
    job_id: string;
    stage: InterviewSessionRecord["stage"];
    interview_type: InterviewSessionRecord["interview_type"];
    target_duration_mins: number;
    actual_duration_secs: number;
    interview_plan: unknown;
    created_at: string;
    completed_at: string | null;
    job_descriptions?: { id: string; title: string; company: string } | null;
    interview_reports?: DBReportRow[] | null;
  }

  const sessionRow = session as unknown as DBSessionJoinedRow;
  const reportRow = report as unknown as DBReportRow | null;

  const formattedTurns: InterviewTurnRecord[] = (turns || []).map((t) => ({
    id: t.id,
    session_id: t.session_id,
    turn_number: t.turn_number,
    speaker: t.speaker,
    content: t.content,
    turn_evaluation: t.turn_evaluation as InterviewTurnRecord["turn_evaluation"],
    created_at: t.created_at,
  }));

  const formattedReport: InterviewReportRecord | null = reportRow
    ? {
        id: reportRow.id,
        session_id: reportRow.session_id,
        overall_score: reportRow.overall_score,
        category_scores: reportRow.category_scores || {
          technical_accuracy: reportRow.overall_score,
          system_architecture: reportRow.overall_score,
          problem_solving: reportRow.overall_score,
          communication_clarity: reportRow.overall_score,
        },
        verdict:
          reportRow.overall_score >= 85
            ? "Strong Hire"
            : reportRow.overall_score >= 75
            ? "Hire"
            : reportRow.overall_score >= 60
            ? "Leaning Hire"
            : "Needs Improvement",
        strengths: reportRow.strengths || [],
        improvement_areas: reportRow.improvement_areas || [],
        executive_summary: reportRow.executive_summary,
        recommended_practice_topics: ["Distributed Systems", "SQL Indexing"],
        created_at: reportRow.created_at,
      }
    : null;

  const result: InterviewSessionRecord = {
    id: sessionRow.id,
    user_id: sessionRow.user_id,
    job_id: sessionRow.job_id,
    stage: sessionRow.stage,
    interview_type: sessionRow.interview_type,
    target_duration_mins: sessionRow.target_duration_mins,
    actual_duration_secs: sessionRow.actual_duration_secs,
    interview_plan: sessionRow.interview_plan as unknown as InterviewPlan,
    created_at: sessionRow.created_at,
    completed_at: sessionRow.completed_at,
    job_title: sessionRow.job_descriptions?.title,
    job_company: sessionRow.job_descriptions?.company,
    turns: formattedTurns,
    report: formattedReport,
  };

  return { success: true, data: result, isDemo: false };
}

/**
 * Submits a candidate answer, evaluates response, generates next agent turn,
 * and completes session with final scorecard report when target turns are reached.
 * Idempotently handles duplicate submissions.
 */
export async function submitInterviewTurnAction(
  rawInput: SubmitTurnInput
): Promise<ActionResult<InterviewSessionRecord>> {
  const parsed = submitTurnSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid turn submission.",
    };
  }
  const input = parsed.data;

  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Demo Mode
  if (isDemoSession || !isSupabaseConfigured()) {
    const list = getDemoSessionsFromCookie(cookieStore.get(DEMO_SESSIONS_COOKIE)?.value);
    const session = list.find((s) => s.id === input.session_id);
    if (!session) return { success: false, error: "Session not found." };

    const turns = session.turns || [];
    const expectedCandidateTurnNumber = turns.length + 1;

    // Idempotency: If turn already processed
    if (input.turn_number < expectedCandidateTurnNumber) {
      return { success: true, data: session, isDemo: true };
    }

    const candidateTurn: InterviewTurnRecord = {
      id: `demo-turn-${expectedCandidateTurnNumber}`,
      session_id: session.id,
      turn_number: expectedCandidateTurnNumber,
      speaker: "candidate",
      content: input.candidate_answer,
      turn_evaluation: null,
      created_at: new Date().toISOString(),
    };

    const updatedTurns = [...turns, candidateTurn];

    // Dummy mock JD for evaluation
    const demoJD: JobDescription = {
      id: session.job_id,
      user_id: "demo-user",
      title: session.job_title || "Software Engineer",
      company: session.job_company || "Target Co",
      location: "Remote",
      employment_type: "Full-time",
      seniority_level: "Senior",
      parsed_skills: ["System Design", "Distributed Systems", "TypeScript", "Node.js"],
      requirements: [],
      raw_text: "Backend engineering with distributed systems and databases.",
      status: "active",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let knowledgeContext = "";
    try {
      const retrieval = await retrieveRelevantPassages({
        query: input.candidate_answer.slice(0, 300),
        top_k: 2,
        threshold: 0.40,
      });
      if (retrieval.passages.length > 0) {
        knowledgeContext = `\nAUTHORITATIVE TECHNICAL BENCHMARK (Curated Standards):\n${retrieval.passages
          .map((p) => `- [${p.source_title}] (${p.heading_path || p.publisher}): "${p.content.slice(0, 250)}..."`)
          .join("\n")}\nGround your technical accuracy assessment and follow-up probe in these authoritative standards.\n`;
      }
    } catch {
      // Non-blocking
    }

    const agentResp = await processNextTurn(
      session,
      updatedTurns,
      input.candidate_answer,
      demoJD,
      undefined,
      knowledgeContext
    );

    const agentTurn: InterviewTurnRecord = {
      id: `demo-turn-${expectedCandidateTurnNumber + 1}`,
      session_id: session.id,
      turn_number: expectedCandidateTurnNumber + 1,
      speaker: "agent",
      content: `${agentResp.acknowledgment}\n\n${agentResp.follow_up_or_next_question}`,
      turn_evaluation: agentResp.turn_evaluation,
      created_at: new Date().toISOString(),
    };

    const finalTurns = [...updatedTurns, agentTurn];
    session.turns = finalTurns;

    if (agentResp.is_final) {
      session.stage = "completed";
      session.completed_at = new Date().toISOString();
      const report = await synthesizeFinalReport(session, finalTurns, demoJD);
      session.report = report;
    }

    const updatedList = [session, ...list.filter((s) => s.id !== session.id)];
    cookieStore.set(DEMO_SESSIONS_COOKIE, JSON.stringify(updatedList), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    revalidatePath("/interviews");
    return { success: true, data: session, isDemo: true };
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

  // Load session
  const { data: sessionRow, error: sErr } = await supabase
    .from("interview_sessions")
    .select(`*, job_descriptions:job_descriptions(*)`)
    .eq("id", input.session_id)
    .eq("user_id", user.id)
    .single();

  if (sErr || !sessionRow) {
    return { success: false, error: "Interview session not found." };
  }

  if (sessionRow.stage === "completed" || sessionRow.stage === "cancelled") {
    return { success: false, error: "This interview session has already concluded." };
  }

  // Load turns
  const { data: turnsData } = await supabase
    .from("interview_turns")
    .select("*")
    .eq("session_id", input.session_id)
    .order("turn_number", { ascending: true });

  const existingTurns: InterviewTurnRecord[] = (turnsData || []).map((t) => ({
    id: t.id,
    session_id: t.session_id,
    turn_number: t.turn_number,
    speaker: t.speaker,
    content: t.content,
    turn_evaluation: t.turn_evaluation as InterviewTurnRecord["turn_evaluation"],
    created_at: t.created_at,
  }));

  const nextTurnNumber = existingTurns.length + 1;

  // Idempotency: Reject turn sequence mismatches
  if (input.turn_number < nextTurnNumber) {
    const fresh = await getInterviewSessionAction(input.session_id);
    return fresh;
  }

  // Insert Candidate Turn
  const { data: candTurnRow, error: candTurnErr } = await supabase
    .from("interview_turns")
    .insert({
      session_id: input.session_id,
      turn_number: nextTurnNumber,
      speaker: "candidate",
      content: input.candidate_answer,
    })
    .select()
    .single();

  if (candTurnErr || !candTurnRow) {
    return { success: false, error: "Failed to save candidate turn." };
  }

  const turnsWithCandidate: InterviewTurnRecord[] = [
    ...existingTurns,
    {
      id: candTurnRow.id,
      session_id: candTurnRow.session_id,
      turn_number: candTurnRow.turn_number,
      speaker: "candidate",
      content: candTurnRow.content,
      created_at: candTurnRow.created_at,
    },
  ];

  const jd = sessionRow.job_descriptions as unknown as JobDescription;
  const currentSessionRecord: InterviewSessionRecord = {
    id: sessionRow.id,
    user_id: sessionRow.user_id,
    job_id: sessionRow.job_id,
    stage: sessionRow.stage,
    interview_type: sessionRow.interview_type,
    target_duration_mins: sessionRow.target_duration_mins,
    actual_duration_secs: sessionRow.actual_duration_secs,
    interview_plan: sessionRow.interview_plan as unknown as InterviewPlan,
    created_at: sessionRow.created_at,
    completed_at: sessionRow.completed_at,
    job_title: jd?.title,
    job_company: jd?.company,
  };

  let knowledgeContext = "";
  try {
    const retrieval = await retrieveRelevantPassages({
      query: input.candidate_answer.slice(0, 300),
      top_k: 2,
      threshold: 0.40,
    });
    if (retrieval.passages.length > 0) {
      knowledgeContext = `\nAUTHORITATIVE TECHNICAL BENCHMARK (Curated Standards):\n${retrieval.passages
        .map((p) => `- [${p.source_title}] (${p.heading_path || p.publisher}): "${p.content.slice(0, 250)}..."`)
        .join("\n")}\nGround your technical accuracy assessment and follow-up probe in these authoritative standards.\n`;
    }
  } catch {
    // Non-blocking
  }

  // Generate Agent Response
  const agentResponse = await processNextTurn(
    currentSessionRecord,
    turnsWithCandidate,
    input.candidate_answer,
    jd,
    undefined,
    knowledgeContext
  );

  const agentFullContent = `${agentResponse.acknowledgment}\n\n${agentResponse.follow_up_or_next_question}`;

  // Insert Agent Turn
  const { data: agentTurnRow, error: agentTurnErr } = await supabase
    .from("interview_turns")
    .insert({
      session_id: input.session_id,
      turn_number: nextTurnNumber + 1,
      speaker: "agent",
      content: agentFullContent,
      turn_evaluation: agentResponse.turn_evaluation as unknown as Json,
    })
    .select()
    .single();

  if (agentTurnErr) {
    console.error("Error persisting agent turn:", agentTurnErr);
  }

  const allTurns: InterviewTurnRecord[] = [
    ...turnsWithCandidate,
    {
      id: agentTurnRow?.id || `turn-${nextTurnNumber + 1}`,
      session_id: input.session_id,
      turn_number: nextTurnNumber + 1,
      speaker: "agent",
      content: agentFullContent,
      turn_evaluation: agentResponse.turn_evaluation,
      created_at: agentTurnRow?.created_at || new Date().toISOString(),
    },
  ];

  let finalReport: InterviewReportRecord | null = null;

  // Complete session if final
  if (agentResponse.is_final) {
    finalReport = await synthesizeFinalReport(currentSessionRecord, allTurns, jd);

    // Save report in interview_reports
    const { error: reportInsertErr } = await supabase.from("interview_reports").insert({
      session_id: input.session_id,
      overall_score: finalReport.overall_score,
      category_scores: finalReport.category_scores as unknown as Json,
      strengths: finalReport.strengths as unknown as Json,
      improvement_areas: finalReport.improvement_areas as unknown as Json,
      executive_summary: finalReport.executive_summary,
    });

    if (reportInsertErr) {
      console.error("Failed to persist interview report:", reportInsertErr);
    }

    // Update session stage
    await supabase
      .from("interview_sessions")
      .update({
        stage: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", input.session_id)
      .eq("user_id", user.id);
  }

  revalidatePath("/interviews");
  revalidatePath("/dashboard");

  const refreshedSession: InterviewSessionRecord = {
    ...currentSessionRecord,
    stage: agentResponse.is_final ? "completed" : "in_progress",
    completed_at: agentResponse.is_final ? new Date().toISOString() : null,
    turns: allTurns,
    report: finalReport,
  };

  return { success: true, data: refreshedSession, isDemo: false };
}

/**
 * Abandons an active interview session early.
 */
export async function abandonInterviewSessionAction(
  sessionId: string
): Promise<ActionResult<{ abandonedId: string }>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  if (isDemoSession || !isSupabaseConfigured()) {
    const list = getDemoSessionsFromCookie(cookieStore.get(DEMO_SESSIONS_COOKIE)?.value);
    const updated = list.map((s) => (s.id === sessionId ? { ...s, stage: "cancelled" as const } : s));
    cookieStore.set(DEMO_SESSIONS_COOKIE, JSON.stringify(updated), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });
    revalidatePath("/interviews");
    return { success: true, data: { abandonedId: sessionId }, isDemo: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized." };

  await supabase
    .from("interview_sessions")
    .update({ stage: "cancelled" })
    .eq("id", sessionId)
    .eq("user_id", user.id);

  revalidatePath("/interviews");
  return { success: true, data: { abandonedId: sessionId }, isDemo: false };
}

/**
 * Retrieves all past interview sessions for the signed-in user.
 */
export async function getUserInterviewSessionsAction(
  jobId?: string
): Promise<ActionResult<InterviewSessionRecord[]>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  if (isDemoSession || !isSupabaseConfigured()) {
    const raw = getDemoSessionsFromCookie(cookieStore.get(DEMO_SESSIONS_COOKIE)?.value);
    const filtered = jobId ? raw.filter((s) => s.job_id === jobId) : raw;
    return { success: true, data: filtered, isDemo: true };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized." };

  let query = supabase
    .from("interview_sessions")
    .select(`
      *,
      job_descriptions:job_descriptions ( id, title, company ),
      interview_reports:interview_reports (*)
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (jobId) {
    query = query.eq("job_id", jobId);
  }

  const { data, error } = await query;
  if (error) {
    return { success: false, error: error.message };
  }

  interface DBSessionWithRelations {
    id: string;
    user_id: string;
    job_id: string;
    stage: InterviewSessionRecord["stage"];
    interview_type: InterviewSessionRecord["interview_type"];
    target_duration_mins: number;
    actual_duration_secs: number;
    interview_plan: unknown;
    created_at: string;
    completed_at: string | null;
    job_descriptions?: { id: string; title: string; company: string } | null;
    interview_reports?: Array<{
      id: string;
      session_id: string;
      overall_score: number;
      category_scores: InterviewReportRecord["category_scores"];
      strengths: string[];
      improvement_areas: string[];
      executive_summary: string;
      created_at: string;
    }> | null;
  }

  const rows = (data || []) as unknown as DBSessionWithRelations[];

  const formatted: InterviewSessionRecord[] = rows.map((s) => ({
    id: s.id,
    user_id: s.user_id,
    job_id: s.job_id,
    stage: s.stage,
    interview_type: s.interview_type,
    target_duration_mins: s.target_duration_mins,
    actual_duration_secs: s.actual_duration_secs,
    interview_plan: s.interview_plan as unknown as InterviewPlan,
    created_at: s.created_at,
    completed_at: s.completed_at,
    job_title: s.job_descriptions?.title,
    job_company: s.job_descriptions?.company,
    report: s.interview_reports?.[0]
      ? {
          id: s.interview_reports[0].id,
          session_id: s.id,
          overall_score: s.interview_reports[0].overall_score,
          category_scores: s.interview_reports[0].category_scores,
          verdict:
            s.interview_reports[0].overall_score >= 85
              ? "Strong Hire"
              : s.interview_reports[0].overall_score >= 75
              ? "Hire"
              : s.interview_reports[0].overall_score >= 60
              ? "Leaning Hire"
              : "Needs Improvement",
          strengths: s.interview_reports[0].strengths || [],
          improvement_areas: s.interview_reports[0].improvement_areas || [],
          executive_summary: s.interview_reports[0].executive_summary,
          recommended_practice_topics: ["Distributed Systems", "Database Indexing"],
          created_at: s.interview_reports[0].created_at,
        }
      : null,
  }));

  return { success: true, data: formatted, isDemo: false };
}

function getDemoSessionsFromCookie(val?: string): InterviewSessionRecord[] {
  if (!val) return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
