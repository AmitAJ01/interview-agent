"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import {
  getResumeAnalysesAction,
  uploadAndAnalyzeResumeAction,
  deleteResumeAnalysisAction,
} from "@/lib/resume-actions";
import { StoredAnalysisItem } from "@/types/resume-analysis";
import { ResumeUploadZone } from "@/components/resumes/resume-upload-zone";
import { ResumeAnalysisView } from "@/components/resumes/resume-analysis-view";
import { ResumeHistoryList } from "@/components/resumes/resume-history-list";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Briefcase,
  AlertCircle,
  FileCheck,
  ChevronDown,
  RefreshCw,
  Layers,
} from "lucide-react";

export default function ResumesPage() {
  const {
    jobDescriptions,
    activeJob,
    setActiveJobId,
    isLoading: isWorkspaceLoading,
    setIsCreateModalOpen,
  } = useWorkspace();

  const [analyses, setAnalyses] = React.useState<StoredAnalysisItem[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = React.useState<StoredAnalysisItem | null>(null);
  const [isLoadingAnalyses, setIsLoadingAnalyses] = React.useState(true);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [analyzingStep, setAnalyzingStep] = React.useState("");
  const [errorNotice, setErrorNotice] = React.useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = React.useState<string | null>(null);
  const [filterByActiveJob, setFilterByActiveJob] = React.useState(false);

  // Fetch analyses for a specific target or all
  const loadAnalyses = React.useCallback((jobId?: string) => {
    setIsLoadingAnalyses(true);
    getResumeAnalysesAction(jobId)
      .then((res) => {
        if (res.success && res.data) {
          setAnalyses(res.data);
          if (res.data.length > 0) {
            setSelectedAnalysis((curr) => {
              if (curr && res.data?.some((a) => a.id === curr.id)) {
                return res.data?.find((a) => a.id === curr.id) || null;
              }
              return res.data?.[0] || null;
            });
          } else {
            setSelectedAnalysis(null);
          }
        } else if (res.error) {
          setErrorNotice(res.error);
        }
      })
      .catch((err: unknown) => {
        console.error("Failed to load resume analyses:", err);
      })
      .finally(() => {
        setIsLoadingAnalyses(false);
      });
  }, []);

  React.useEffect(() => {
    let isMounted = true;
    const targetId = filterByActiveJob && activeJob ? activeJob.id : undefined;

    getResumeAnalysesAction(targetId)
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          setAnalyses(res.data);
          if (res.data.length > 0) {
            setSelectedAnalysis((curr) => {
              if (curr && res.data?.some((a) => a.id === curr.id)) {
                return res.data?.find((a) => a.id === curr.id) || null;
              }
              return res.data?.[0] || null;
            });
          } else {
            setSelectedAnalysis(null);
          }
        } else if (res.error) {
          setErrorNotice(res.error);
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error("Failed to load resume analyses:", err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingAnalyses(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [filterByActiveJob, activeJob]);

  // Handle file analysis submission
  const handleAnalyzeFile = async (file: File) => {
    if (!activeJob) {
      setErrorNotice("Please select or create a Job Description workspace first.");
      return;
    }

    setErrorNotice(null);
    setIsAnalyzing(true);
    setAnalyzingStep("Encrypting & transferring file to private vault...");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("job_id", activeJob.id);

      const stepTimer1 = setTimeout(() => {
        setAnalyzingStep("Parsing text & verifying document readability...");
      }, 700);

      const stepTimer2 = setTimeout(() => {
        setAnalyzingStep("Cross-examining resume claims against job competencies...");
      }, 1500);

      const stepTimer3 = setTimeout(() => {
        setAnalyzingStep("Generating evidence-grounded insights & interview prompts...");
      }, 2300);

      const result = await uploadAndAnalyzeResumeAction(formData);

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);

      if (result.success && result.data) {
        const newAnalysis = result.data;
        setAnalyses((prev) => [newAnalysis, ...prev.filter((a) => a.id !== newAnalysis.id)]);
        setSelectedAnalysis(newAnalysis);
        setErrorNotice(null);
      } else {
        setErrorNotice(result.error || "Failed to analyze resume.");
      }
    } catch (err: unknown) {
      console.error("Resume analysis error:", err);
      setErrorNotice(
        err instanceof Error ? err.message : "An unexpected error occurred during resume analysis."
      );
    } finally {
      setIsAnalyzing(false);
      setAnalyzingStep("");
    }
  };

  // Handle deletion of an analysis report
  const handleDeleteAnalysis = async (id: string) => {
    setIsDeletingId(id);
    try {
      const res = await deleteResumeAnalysisAction(id);
      if (res.success) {
        setAnalyses((prev) => {
          const updated = prev.filter((a) => a.id !== id);
          if (selectedAnalysis?.id === id) {
            setSelectedAnalysis(updated[0] || null);
          }
          return updated;
        });
      } else {
        setErrorNotice(res.error || "Failed to delete analysis.");
      }
    } catch (err: unknown) {
      console.error("Delete analysis error:", err);
      setErrorNotice("An unexpected error occurred while deleting the analysis.");
    } finally {
      setIsDeletingId(null);
    }
  };

  // If workspaces are still loading
  if (isWorkspaceLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  // If user has zero job descriptions, prompt them to create one first
  if (jobDescriptions.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Resume Intelligence & Gap Analysis
          </h1>
          <p className="text-xs text-slate-400">
            Tailor and diagnose your resume against specific target roles.
          </p>
        </div>

        <EmptyState
          icon={<Briefcase className="h-7 w-7" />}
          title="Create a Job Workspace First"
          description="Resume gap analysis evaluates your experience against the exact requirements of a target role. Please create or save a Job Description to begin."
          actionLabel="Create Job Workspace"
          onAction={() => setIsCreateModalOpen(true)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Resume Intelligence & Gap Analysis</span>
            <Badge variant="indigo" className="text-[10px] hidden sm:inline-flex">
              Phase 3 Live
            </Badge>
          </h1>
          <p className="text-xs text-slate-400">
            Cross-examine your resume against your target role with verifiable evidence citations and zero hallucinations.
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
            onClick={() => loadAnalyses(filterByActiveJob && activeJob ? activeJob.id : undefined)}
            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
            title="Refresh Analyses"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAnalyses ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Global Error Banner */}
      {errorNotice && (
        <Alert variant="destructive">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorNotice}</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setErrorNotice(null)}
              className="text-[11px] h-6 px-2 text-rose-300 hover:text-white"
            >
              Dismiss
            </Button>
          </div>
        </Alert>
      )}

      {/* Target JD Context Banner */}
      {activeJob && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-indigo-500/20 bg-indigo-950/20 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
            <span className="text-slate-400">Target Workspace:</span>
            <span className="font-semibold text-white">{activeJob.title}</span>
            <span className="text-slate-500">&bull;</span>
            <span className="text-indigo-300">{activeJob.company}</span>
            <Badge variant="outline" className="text-[10px] uppercase">
              {activeJob.seniority_level || "Mid-Senior"}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFilterByActiveJob((prev) => !prev)}
              className="text-[11px] text-slate-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
            >
              <Layers className="h-3 w-3" />
              {filterByActiveJob ? "Showing active JD analyses" : "Showing all analyses"}
            </button>
          </div>
        </div>
      )}

      {/* Upload Zone */}
      <ResumeUploadZone
        activeJob={activeJob}
        onAnalyze={handleAnalyzeFile}
        isAnalyzing={isAnalyzing}
        analyzingStep={analyzingStep}
      />

      {/* Main Analysis Display & History */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 pt-2">
        {/* Left 2 Columns: Selected Analysis Report */}
        <div className="xl:col-span-2 space-y-6">
          {isLoadingAnalyses && !selectedAnalysis ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-80 w-full rounded-2xl" />
            </div>
          ) : selectedAnalysis ? (
            <ResumeAnalysisView
              analysis={selectedAnalysis}
              onDelete={handleDeleteAnalysis}
              onRerun={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center space-y-3 bg-slate-900/20">
              <FileCheck className="h-10 w-10 mx-auto text-slate-600" />
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-white">No Diagnostic Selected</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Upload a PDF or DOCX resume above to evaluate alignment against {activeJob?.title || "your target role"}.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Previous Analyses History */}
        <div className="xl:col-span-1 space-y-4">
          <ResumeHistoryList
            analyses={analyses}
            selectedId={selectedAnalysis?.id || null}
            onSelect={(item) => setSelectedAnalysis(item)}
            onDelete={handleDeleteAnalysis}
            isDeletingId={isDeletingId}
          />
        </div>
      </div>
    </div>
  );
}
