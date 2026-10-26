"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import {
  getPracticeQuestionsAction,
  getPracticeAnalyticsAction,
  generateQuestionForJobAction,
  submitPracticeAttemptAction,
} from "@/lib/practice-actions";
import {
  PracticeQuestion,
  PracticeAnalytics,
  PracticeFilter,
  SubmitAttemptInput,
  GenerateQuestionInput,
  PracticeAttemptRecord,
} from "@/types/practice";
import { PracticeAnalyticsStrip } from "@/components/practice/practice-analytics-strip";
import { PracticeFilterBar } from "@/components/practice/practice-filter-bar";
import { PracticeQuestionModal } from "@/components/practice/practice-question-modal";
import { GenerateQuestionModal } from "@/components/practice/generate-question-modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Briefcase,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ChevronDown,
  Layers,
  Search,
} from "lucide-react";

export default function PracticePage() {
  const {
    jobDescriptions,
    activeJob,
    setActiveJobId,
    isLoading: isWorkspaceLoading,
    setIsCreateModalOpen,
  } = useWorkspace();

  const [questions, setQuestions] = React.useState<PracticeQuestion[]>([]);
  const [analytics, setAnalytics] = React.useState<PracticeAnalytics | null>(null);
  const [filter, setFilter] = React.useState<PracticeFilter>({
    category: "all",
    difficulty: "all",
    question_type: "all",
    status: "all",
    search: "",
  });

  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // Active question being practiced
  const [practicingQuestion, setPracticingQuestion] = React.useState<PracticeQuestion | null>(null);

  // Modal for generating a new question
  const [isGenerateModalOpen, setIsGenerateModalOpen] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const [refreshCount, setRefreshCount] = React.useState(0);

  // Load questions and analytics on mount and filter changes
  React.useEffect(() => {
    if (!activeJob) return;
    let isMounted = true;

    Promise.all([
      getPracticeQuestionsAction(activeJob.id, filter),
      getPracticeAnalyticsAction(activeJob.id),
    ])
      .then(([qRes, aRes]) => {
        if (!isMounted) return;
        if (qRes.success && qRes.data) {
          setQuestions(qRes.data);
        } else if (qRes.error) {
          setErrorMessage(qRes.error);
        }

        if (aRes.success && aRes.data) {
          setAnalytics(aRes.data);
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error("Failed to load practice questions:", err);
        setErrorMessage("Failed to load practice data.");
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [activeJob, filter, refreshCount]);

  // Handle attempt submission
  const handleSubmitAttempt = async (
    input: SubmitAttemptInput,
    q: PracticeQuestion
  ): Promise<PracticeAttemptRecord | null> => {
    try {
      const res = await submitPracticeAttemptAction(input, q);
      if (res.success && res.data) {
        const attempt = res.data;
        // Update question's last_attempt locally
        setQuestions((prev) =>
          prev.map((item) =>
            item.id === q.id
              ? {
                  ...item,
                  last_attempt: {
                    status: attempt.status,
                    score: attempt.score,
                    created_at: attempt.created_at,
                  },
                }
              : item
          )
        );

        // Refresh analytics
        if (activeJob) {
          getPracticeAnalyticsAction(activeJob.id).then((aRes) => {
            if (aRes.data) setAnalytics(aRes.data);
          });
        }

        return attempt;
      } else {
        setErrorMessage(res.error || "Failed to submit attempt.");
        return null;
      }
    } catch (err: unknown) {
      console.error("Error submitting attempt:", err);
      setErrorMessage("An unexpected error occurred during submission.");
      return null;
    }
  };

  // Handle generation of new question
  const handleGenerateQuestion = async (input: GenerateQuestionInput) => {
    setIsGenerating(true);
    try {
      const res = await generateQuestionForJobAction(input);
      if (res.success && res.data) {
        const newQ = res.data;
        setQuestions((prev) => [newQ, ...prev]);
        setIsGenerateModalOpen(false);
        setPracticingQuestion(newQ); // Directly open the generated question
      } else {
        setErrorMessage(res.error || "Failed to generate problem.");
      }
    } catch (err: unknown) {
      console.error("Generate question error:", err);
      setErrorMessage("Failed to generate problem.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Workspace loading state
  if (isWorkspaceLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  // If user has zero saved JDs
  if (jobDescriptions.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Technical Practice Hub</h1>
          <p className="text-xs text-slate-400">
            Targeted problem sets calibrated for your saved job descriptions.
          </p>
        </div>

        <EmptyState
          icon={<Briefcase className="h-7 w-7" />}
          title="Create a Job Workspace First"
          description="Technical practice questions are derived from the tech stack, responsibilities, and competencies of a target role. Please save a Job Description to begin practicing."
          actionLabel="Create Job Workspace"
          onAction={() => setIsCreateModalOpen(true)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Technical Practice Hub</span>
            <Badge variant="indigo" className="text-[10px] hidden sm:inline-flex">
              Phase 4 Live
            </Badge>
          </h1>
          <p className="text-xs text-slate-400">
            JD-calibrated problem sets covering DSA, Core CS, SQL, and Role-Specific architectures.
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
            title="Refresh Questions"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Target JD Context Banner */}
      {activeJob && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-indigo-500/20 bg-indigo-950/20 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
            <span className="text-slate-400">Calibrated for:</span>
            <span className="font-semibold text-white">{activeJob.title}</span>
            <span className="text-slate-500">&bull;</span>
            <span className="text-indigo-300">{activeJob.company}</span>
            <Badge variant="outline" className="text-[10px] uppercase">
              {activeJob.seniority_level || "Mid-Senior"}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Layers className="h-3 w-3 text-indigo-400" />
            <span>Targeting {questions.length} problems for this role</span>
          </div>
        </div>
      )}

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

      {/* Analytics & Recommendation Strip */}
      <PracticeAnalyticsStrip analytics={analytics} targetRoleTitle={activeJob?.title} />

      {/* Filters Bar */}
      <PracticeFilterBar
        filter={filter}
        onChange={setFilter}
        onOpenGenerateModal={() => setIsGenerateModalOpen(true)}
        targetRoleTitle={activeJob?.title}
      />

      {/* Questions List */}
      <div className="space-y-3">
        {isLoading && questions.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : questions.length > 0 ? (
          questions.map((q) => {
            const hasPassed = q.last_attempt?.status === "passed";
            const hasAttempted = Boolean(q.last_attempt);

            return (
              <Card
                key={q.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70 transition-all"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Difficulty Badge */}
                    <Badge
                      variant={
                        q.difficulty === "easy"
                          ? "success"
                          : q.difficulty === "medium"
                          ? "warning"
                          : "danger"
                      }
                      className="text-[10px] uppercase font-semibold"
                    >
                      {q.difficulty}
                    </Badge>

                    {/* Category Badge */}
                    <Badge variant="indigo" className="text-[10px] uppercase">
                      {q.category.replace("_", " ")}
                    </Badge>

                    {/* Format Badge */}
                    <span className="text-[10px] text-slate-400 font-mono bg-slate-950/60 px-2 py-0.5 rounded border border-slate-800 uppercase">
                      {q.question_type}
                    </span>

                    {/* Source label */}
                    {q.is_ai_generated ? (
                      <span className="flex items-center gap-1 text-[11px] text-indigo-400 font-medium">
                        <Sparkles className="h-3 w-3" />
                        AI Calibrated
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-500">
                        Deterministic Bank
                      </span>
                    )}

                    {/* Passed / Attempted Status */}
                    {hasPassed ? (
                      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium ml-auto md:ml-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Solved ({q.last_attempt?.score} pts)
                      </span>
                    ) : hasAttempted ? (
                      <span className="text-[11px] text-amber-400 font-medium ml-auto md:ml-0">
                        Attempted ({q.last_attempt?.score} pts)
                      </span>
                    ) : null}
                  </div>

                  <h3 className="text-sm font-semibold text-white tracking-tight hover:text-indigo-300 transition-colors cursor-pointer" onClick={() => setPracticingQuestion(q)}>
                    {q.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {q.prompt}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {q.tags.map((tag, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-slate-950/60 px-2 py-0.5 text-[10px] text-slate-400 border border-slate-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={hasPassed ? "secondary" : "default"}
                    onClick={() => setPracticingQuestion(q)}
                    className="text-xs"
                  >
                    {hasPassed ? "Review & Retry" : "Solve Problem"}
                  </Button>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center space-y-3 bg-slate-900/20">
            <Search className="h-10 w-10 mx-auto text-slate-600" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">No Matching Problems Found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Try adjusting your search criteria or category filters, or generate a new custom problem above.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setFilter({
                  category: "all",
                  difficulty: "all",
                  question_type: "all",
                  status: "all",
                  search: "",
                })
              }
              className="text-xs mt-2"
            >
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* Interactive Question Practice Modal */}
      <PracticeQuestionModal
        question={practicingQuestion}
        isOpen={Boolean(practicingQuestion)}
        onClose={() => setPracticingQuestion(null)}
        onSubmitAttempt={handleSubmitAttempt}
      />

      {/* Generate Custom Question Modal */}
      <GenerateQuestionModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        activeJob={activeJob}
        onGenerate={handleGenerateQuestion}
        isGenerating={isGenerating}
      />
    </div>
  );
}
