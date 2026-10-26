"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Briefcase,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

export default function JobsPage() {
  const { jobDescriptions, activeJob, setActiveJobId, deleteJobDescription, setIsCreateModalOpen } = useWorkspace();
  const [search, setSearch] = React.useState("");
  const [selectedJDId, setSelectedJDId] = React.useState<string | null>(
    activeJob?.id || (jobDescriptions[0]?.id ?? null)
  );

  const filteredJDs = jobDescriptions.filter(
    (jd) =>
      jd.title.toLowerCase().includes(search.toLowerCase()) ||
      jd.company.toLowerCase().includes(search.toLowerCase())
  );

  const selectedJD = jobDescriptions.find((j) => j.id === selectedJDId) || filteredJDs[0] || null;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Job Description Workspaces
          </h1>
          <p className="text-xs text-slate-400">
            Create and maintain tailored prep workspaces for every role you are targeting.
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
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
        <input
          type="text"
          placeholder="Filter by role title or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 w-full rounded-lg border border-slate-800 bg-slate-900/90 pl-9 pr-4 text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {filteredJDs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No Job Workspaces Found"
          description="You haven't created any workspaces matching your search. Create one to begin your JD-driven interview prep."
          actionLabel="Create Workspace"
          onAction={() => setIsCreateModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Workspaces List (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            {filteredJDs.map((jd) => {
              const isSelected = selectedJD?.id === jd.id;
              const isTargetActive = activeJob?.id === jd.id;

              return (
                <div
                  key={jd.id}
                  onClick={() => setSelectedJDId(jd.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-500/80 bg-slate-900/90 shadow-md shadow-indigo-950/40"
                      : "border-slate-800/80 bg-slate-900/40 hover:border-slate-700/80 hover:bg-slate-900/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{jd.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        <span className="font-medium text-indigo-400">{jd.company}</span> • {jd.location || "Remote"}
                      </p>
                    </div>

                    {isTargetActive && (
                      <Badge variant="indigo" className="text-[10px] shrink-0">
                        Active Target
                      </Badge>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
                    <span className="text-emerald-400 font-medium">{jd.seniority_level}</span>
                    <span>Added {new Date(jd.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Workspace Deep Dive (7 cols) */}
          <div className="lg:col-span-7">
            {selectedJD ? (
              <Card className="h-full flex flex-col justify-between">
                <div>
                  <CardHeader className="flex flex-row items-start justify-between pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-xl">{selectedJD.title}</CardTitle>
                        {activeJob?.id === selectedJD.id && (
                          <Badge variant="indigo" className="text-[10px]">
                            Active Target
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-white">{selectedJD.company}</span>
                        <span>•</span>
                        <span>{selectedJD.location || "Remote"}</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-medium">{selectedJD.seniority_level}</span>
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2">
                      {activeJob?.id !== selectedJD.id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveJobId(selectedJD.id)}
                          className="text-xs h-8"
                        >
                          Set as Target
                        </Button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm(`Delete workspace "${selectedJD.title}"?`)) {
                            deleteJobDescription(selectedJD.id);
                          }
                        }}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete Workspace"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5 pt-2">
                    {/* Extracted Skills */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                        AI-Extracted Core Competencies
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(Array.isArray(selectedJD.parsed_skills) ? selectedJD.parsed_skills : []).map((skill, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-indigo-200 border border-slate-700 font-medium"
                          >
                            {String(skill)}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Raw Job Description Text */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Raw Job Description
                      </h4>
                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 max-h-72 overflow-y-auto font-mono text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
                        {selectedJD.raw_text}
                      </div>
                    </div>
                  </CardContent>
                </div>

                <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 rounded-b-xl flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="glow"
                    onClick={() => setActiveJobId(selectedJD.id)}
                    className="text-xs"
                  >
                    Calibrate All Prep to this JD
                  </Button>
                </div>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
