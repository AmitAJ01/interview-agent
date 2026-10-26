"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import {
  createInterviewSessionAction,
  getInterviewSessionAction,
  submitInterviewTurnAction,
  abandonInterviewSessionAction,
  getUserInterviewSessionsAction,
} from "@/lib/interview-actions";
import { getResumeAnalysesAction } from "@/lib/resume-actions";
import { StoredAnalysisItem } from "@/types/resume-analysis";
import {
  InterviewSessionRecord,
  CreateInterviewSessionInput,
  SubmitTurnInput,
} from "@/types/interview";
import { InterviewSetupCard } from "@/components/interviews/interview-setup-card";
import { InterviewActiveSession } from "@/components/interviews/interview-active-session";
import { InterviewScorecardView } from "@/components/interviews/interview-scorecard-view";
import { InterviewSessionsList } from "@/components/interviews/interview-sessions-list";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Briefcase,
  AlertCircle,
  ChevronDown,
  RotateCcw,
} from "lucide-react";

export default function InterviewsPage() {
  const {
    jobDescriptions,
    activeJob,
    setActiveJobId,
    isLoading: isWorkspaceLoading,
    setIsCreateModalOpen,
  } = useWorkspace();

  const [activeSession, setActiveSession] = React.useState<InterviewSessionRecord | null>(null);
  const [pastSessions, setPastSessions] = React.useState<InterviewSessionRecord[]>([]);
  const [resumeAnalyses, setResumeAnalyses] = React.useState<StoredAnalysisItem[]>([]);
  const [isStarting, setIsStarting] = React.useState(false);
  const [isProcessingTurn, setIsProcessingTurn] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [refreshCount, setRefreshCount] = React.useState(0);

  // Load past sessions and resume analyses
  React.useEffect(() => {
    if (!activeJob) return;
    let isMounted = true;

    Promise.all([
      getUserInterviewSessionsAction(activeJob.id),
      getResumeAnalysesAction(activeJob.id),
    ])
      .then(([sessionsRes, resumesRes]) => {
        if (!isMounted) return;
        if (sessionsRes.success && sessionsRes.data) {
          setPastSessions(sessionsRes.data);
        }
        if (resumesRes.success && resumesRes.data) {
          setResumeAnalyses(resumesRes.data);
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error("Failed to load interview context:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [activeJob, refreshCount]);

  // Handler: Start a new interview session
  const handleStartSession = async (input: CreateInterviewSessionInput) => {
    setIsStarting(true);
    setErrorMessage(null);
    try {
      const res = await createInterviewSessionAction(input);
      if (res.success && res.data) {
        setActiveSession(res.data);
        setPastSessions((prev) => [res.data!, ...prev]);
      } else {
        setErrorMessage(res.error || "Failed to initialize interview agent.");
      }
    } catch (err: unknown) {
      console.error("Error creating interview session:", err);
      setErrorMessage("An unexpected error occurred while starting the session.");
    } finally {
      setIsStarting(false);
    }
  };

  // Handler: Submit a turn answer
  const handleSubmitTurn = async (input: SubmitTurnInput) => {
    setIsProcessingTurn(true);
    setErrorMessage(null);
    try {
      const res = await submitInterviewTurnAction(input);
      if (res.success && res.data) {
        setActiveSession(res.data);
        // Update session in past list
        setPastSessions((prev) =>
          prev.map((s) => (s.id === res.data!.id ? res.data! : s))
        );
      } else {
        setErrorMessage(res.error || "Failed to process turn evaluation.");
      }
    } catch (err: unknown) {
      console.error("Error submitting interview turn:", err);
      setErrorMessage("An unexpected error occurred while evaluating your response.");
    } finally {
      setIsProcessingTurn(false);
    }
  };

  // Handler: Abandon active session early
  const handleAbandonSession = async (sessionId: string) => {
    try {
      const res = await abandonInterviewSessionAction(sessionId);
      if (res.success) {
        setActiveSession((curr) => (curr ? { ...curr, stage: "cancelled" } : null));
        setPastSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, stage: "cancelled" } : s))
        );
      }
    } catch (err: unknown) {
      console.error("Error abandoning session:", err);
    }
  };

  // Handler: Select a past session to inspect
  const handleSelectPastSession = async (session: InterviewSessionRecord) => {
    if (session.turns && session.turns.length > 0) {
      setActiveSession(session);
    } else {
      const res = await getInterviewSessionAction(session.id);
      if (res.success && res.data) {
        setActiveSession(res.data);
      }
    }
  };

  // Workspace loading state
  if (isWorkspaceLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  // If user has zero saved JDs
  if (jobDescriptions.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">AI Mock Interview Agent</h1>
          <p className="text-xs text-slate-400">
            Simulate realistic technical interview loops tailored to your target job workspaces.
          </p>
        </div>

        <EmptyState
          icon={<Briefcase className="h-7 w-7" />}
          title="Create a Job Workspace First"
          description="The AI Interview Agent tailors its persona, question difficulty, and evaluation rubrics specifically to a target role. Please save a Job Description to begin."
          actionLabel="Create Job Workspace"
          onAction={() => setIsCreateModalOpen(true)}
        />
      </div>
    );
  }

  // 1. Render Active Live Session Room
  if (activeSession && activeSession.stage === "in_progress") {
    return (
      <div className="space-y-4">
        {errorMessage && (
          <Alert variant="destructive">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setErrorMessage(null)}
                className="text-[11px] h-6 px-2 text-rose-300 hover:text-white"
              >
                Dismiss
              </Button>
            </div>
          </Alert>
        )}

        <InterviewActiveSession
          session={activeSession}
          onSubmitTurn={handleSubmitTurn}
          onAbandonSession={handleAbandonSession}
          isProcessingTurn={isProcessingTurn}
        />
      </div>
    );
  }

  // 2. Render Completed Scorecard View
  if (activeSession && (activeSession.stage === "completed" || activeSession.stage === "cancelled")) {
    return (
      <div className="space-y-6">
        <InterviewScorecardView
          session={activeSession}
          onResetToSetup={() => setActiveSession(null)}
        />
      </div>
    );
  }

  // 3. Render Setup & History Hub
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>AI Mock Interview Agent</span>
            <Badge variant="indigo" className="text-[10px] hidden sm:inline-flex">
              Phase 5 Live
            </Badge>
          </h1>
          <p className="text-xs text-slate-400">
            Interactive multi-turn simulations calibrated for your target role with evidence-backed debrief scorecards.
          </p>
        </div>

        {/* Workspace Quick-Selector */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              aria-label="Select Target Job Description"
              value={activeJob?.id || ""}
              onChange={(e) => setActiveJobId(e.target.value)}
              className="appearance-none rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 pr-9 text-xs text-slate-200 hover:border-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors cursor-pointer"
            >
              {jobDescriptions.map((jd) => (
                <option key={jd.id} value={jd.id}>
                  {jd.title} ({jd.company})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setRefreshCount((c) => c + 1)}
            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
            title="Refresh Sessions"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <Alert variant="destructive">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setErrorMessage(null)}
              className="text-[11px] h-6 px-2 text-rose-300 hover:text-white"
            >
              Dismiss
            </Button>
          </div>
        </Alert>
      )}

      {/* Main Setup Card */}
      {activeJob && (
        <InterviewSetupCard
          activeJob={activeJob}
          resumeAnalyses={resumeAnalyses}
          onStartSession={handleStartSession}
          isStarting={isStarting}
        />
      )}

      {/* Past Sessions List */}
      <InterviewSessionsList
        sessions={pastSessions}
        onSelectSession={handleSelectPastSession}
        activeSessionId={activeSession?.id}
      />
    </div>
  );
}
