"use client";

import * as React from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { RoleProfile } from "@/types/role-profile";
import {
  Briefcase,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Edit3,
  CheckCircle2,
  Calendar,
  MapPin,
  BotMessageSquare,
  FileCheck2,
  Code2,
  RefreshCw,
  Cpu,
} from "lucide-react";

export default function JobsPage() {
  const {
    jobDescriptions,
    activeJob,
    setActiveJobId,
    isLoading,
    error,
    refreshJobs,
    setIsCreateModalOpen,
    setEditingJD,
    setDeletingJD,
    enhanceJobWithAI,
    isDemoMode,
  } = useWorkspace();

  const [search, setSearch] = React.useState("");
  const [userSelectedId, setUserSelectedId] = React.useState<string | null>(null);
  const [isEnhancingAI, setIsEnhancingAI] = React.useState(false);
  const [aiNotice, setAiNotice] = React.useState<{ message: string; type: "success" | "warning" } | null>(null);

  const filteredJDs = React.useMemo(() => {
    return jobDescriptions.filter(
      (jd) =>
        jd.title.toLowerCase().includes(search.toLowerCase()) ||
        jd.company.toLowerCase().includes(search.toLowerCase()) ||
        (jd.location && jd.location.toLowerCase().includes(search.toLowerCase()))
    );
  }, [jobDescriptions, search]);

  const selectedJD = React.useMemo(() => {
    if (userSelectedId) {
      const match = jobDescriptions.find((j) => j.id === userSelectedId);
      if (match) return match;
    }
    return activeJob || filteredJDs[0] || null;
  }, [userSelectedId, activeJob, jobDescriptions, filteredJDs]);

  // Safely parse role profile from requirements JSON
  const roleProfile: RoleProfile | null = React.useMemo(() => {
    if (!selectedJD?.requirements) return null;
    if (
      typeof selectedJD.requirements === "object" &&
      !Array.isArray(selectedJD.requirements) &&
      "required_skills" in (selectedJD.requirements as Record<string, unknown>)
    ) {
      return selectedJD.requirements as unknown as RoleProfile;
    }
    return null;
  }, [selectedJD]);

  const handleEnhanceAI = async () => {
    if (!selectedJD) return;
    setIsEnhancingAI(true);
    setAiNotice(null);
    try {
      const res = await enhanceJobWithAI(selectedJD.id);
      if (res.success) {
        setAiNotice({
          message: "Role profile enhanced with AI intelligence.",
          type: "success",
        });
      } else {
        setAiNotice({
          message: res.error || "AI enhancement skipped. Local analysis active.",
          type: "warning",
        });
      }
    } catch (err: unknown) {
      setAiNotice({
        message: err instanceof Error ? err.message : "Failed to trigger AI enhancement.",
        type: "warning",
      });
    } finally {
      setIsEnhancingAI(false);
    }
  };

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <div className="lg:col-span-7">
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (error) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive" title="Workspace Connection Error">
          {error}
        </Alert>
        <Button onClick={refreshJobs} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry Connection
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Job Description Workspaces
            </h1>
            {isDemoMode && (
              <Badge variant="warning" className="text-[10px]">
                Demo Mode
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Create, calibrate, and manage preparation workspaces for each role you apply for.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateModalOpen(true)}
          variant="glow"
          size="sm"
          className="flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Job Workspace</span>
        </Button>
      </div>

      {/* Search Bar */}
      {jobDescriptions.length > 0 && (
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by title, company, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-800 bg-slate-900/90 pl-9 pr-4 text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      )}

      {/* 3. Empty State */}
      {jobDescriptions.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No Job Workspaces Yet"
          description="You haven't created any target job workspaces. Paste any job posting to isolate your preparation, extract required skills, and calibrate mock interviews."
          actionLabel="Create Your First Workspace"
          onAction={() => setIsCreateModalOpen(true)}
        />
      ) : filteredJDs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/40">
          <p className="text-sm text-slate-400">
            No workspaces matched &ldquo;{search}&rdquo;.
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSearch("")}
            className="mt-3 text-xs text-indigo-400"
          >
            Clear Search Filter
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Workspaces List (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Workspaces ({filteredJDs.length})</span>
              <span className="text-[10px] text-slate-500">Click to inspect</span>
            </div>

            {filteredJDs.map((jd) => {
              const isSelected = selectedJD?.id === jd.id;
              const isTargetActive = activeJob?.id === jd.id;

              return (
                <div
                  key={jd.id}
                  onClick={() => {
                    setUserSelectedId(jd.id);
                    setActiveJobId(jd.id);
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-500/80 bg-indigo-950/20 shadow-md shadow-indigo-950/40"
                      : "border-slate-800/80 bg-slate-900/40 hover:border-slate-700/80 hover:bg-slate-900/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-white truncate max-w-[200px] sm:max-w-[260px]">
                          {jd.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-300">
                        <span className="font-medium text-indigo-400">{jd.company}</span>
                        <span> • </span>
                        <span>{jd.location || "Remote"}</span>
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {isTargetActive ? (
                        <Badge variant="indigo" className="text-[10px]">
                          Active Target
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          {jd.seniority_level}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Short text snippet preview */}
                  <p className="mt-2.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {jd.raw_text}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      Updated {new Date(jd.updated_at).toLocaleDateString()}
                    </span>
                    <span className="text-slate-400 font-medium">
                      {(Array.isArray(jd.parsed_skills) ? jd.parsed_skills.length : 0)} skills
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Workspace Deep Dive (7 cols) */}
          <div className="lg:col-span-7">
            {selectedJD ? (
              <Card className="h-full flex flex-col justify-between border-slate-800/90 bg-slate-900/70">
                <div className="space-y-6">
                  {/* Card Header & Actions */}
                  <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-800/80">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-xl">{selectedJD.title}</CardTitle>
                        {activeJob?.id === selectedJD.id && (
                          <Badge variant="indigo" className="text-[10px]">
                            Active Target
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-white">{selectedJD.company}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {selectedJD.location || "Remote"}
                        </span>
                        <span>•</span>
                        <span className="text-emerald-400 font-medium">{selectedJD.seniority_level}</span>
                        <span>•</span>
                        <span>{selectedJD.employment_type || "Full-time"}</span>
                      </CardDescription>
                    </div>

                    {/* Action buttons: Edit, Delete, Target */}
                    <div className="flex items-center gap-2 shrink-0">
                      {activeJob?.id !== selectedJD.id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveJobId(selectedJD.id)}
                          className="text-xs h-8"
                        >
                          Set Target
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingJD(selectedJD)}
                        className="text-xs h-8 px-2.5"
                        title="Edit Workspace"
                      >
                        <Edit3 className="h-3.5 w-3.5 mr-1" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeletingJD(selectedJD)}
                        className="h-8 px-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        title="Delete Workspace"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6 pt-0">
                    {aiNotice && (
                      <Alert
                        variant={aiNotice.type === "success" ? "success" : "warning"}
                        className="text-xs"
                      >
                        {aiNotice.message}
                      </Alert>
                    )}

                    {/* AI Enhancement Trigger */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/30">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white">Role Intelligence Profile</p>
                          <p className="text-[11px] text-slate-400">
                            Derived competencies & technical topics for this JD
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={isEnhancingAI}
                        onClick={handleEnhanceAI}
                        className="text-xs h-8"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1.5 text-indigo-400" />
                        AI Deep Analysis
                      </Button>
                    </div>

                    {/* Role Profile: Required Skills */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        Core Required Competencies
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(roleProfile?.required_skills || (Array.isArray(selectedJD.parsed_skills) ? selectedJD.parsed_skills : [])).map(
                          (skill, idx) => (
                            <span
                              key={idx}
                              className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-indigo-200 border border-slate-700/80 font-medium"
                            >
                              {String(skill)}
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    {/* Role Profile: Preferred Skills (if any) */}
                    {roleProfile?.preferred_skills && roleProfile.preferred_skills.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                          Preferred / Bonus Competencies
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {roleProfile.preferred_skills.map((skill, idx) => (
                            <span
                              key={idx}
                              className="rounded-md bg-slate-800/60 px-2.5 py-1 text-xs text-slate-300 border border-slate-800 font-medium"
                            >
                              {String(skill)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Interview Topics Derived */}
                    {roleProfile?.interview_topics && roleProfile.interview_topics.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                          <Cpu className="h-3.5 w-3.5 text-purple-400" />
                          Key Technical Interview Focus Areas
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {roleProfile.interview_topics.map((topic, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-slate-200 flex items-center gap-2"
                            >
                              <div className="h-1.5 w-1.5 rounded-full bg-purple-400 shrink-0" />
                              <span className="truncate">{topic}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Key Responsibilities */}
                    {roleProfile?.responsibilities && roleProfile.responsibilities.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                          Key Role Responsibilities
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-300">
                          {roleProfile.responsibilities.map((resp, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-indigo-400 font-bold">•</span>
                              <span className="leading-relaxed">{resp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Raw Job Description */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                          Full Job Posting Text
                        </h4>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {selectedJD.raw_text.length} characters
                        </span>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 max-h-56 overflow-y-auto font-mono text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
                        {selectedJD.raw_text}
                      </div>
                    </div>
                  </CardContent>
                </div>

                {/* Footer Quick Action CTAs */}
                <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 rounded-b-xl flex flex-wrap gap-2.5 items-center justify-between">
                  <span className="text-xs text-slate-400">
                    Target calibrated: <strong className="text-white">{selectedJD.title}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <Link href="/resumes">
                      <Button size="sm" variant="secondary" className="text-xs">
                        <FileCheck2 className="h-3.5 w-3.5 mr-1" />
                        Analyze Resume
                      </Button>
                    </Link>
                    <Link href="/practice">
                      <Button size="sm" variant="secondary" className="text-xs">
                        <Code2 className="h-3.5 w-3.5 mr-1" />
                        Practice Qs
                      </Button>
                    </Link>
                    <Link href="/interviews">
                      <Button size="sm" variant="glow" className="text-xs">
                        <BotMessageSquare className="h-3.5 w-3.5 mr-1" />
                        Mock Interview
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
