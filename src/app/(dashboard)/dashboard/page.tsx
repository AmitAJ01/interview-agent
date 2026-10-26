"use client";

import * as React from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import { MetricCard } from "@/components/dashboard/metric-card";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MOCK_DASHBOARD_DATA } from "@/lib/mock-data";
import {
  Briefcase,
  FileCheck2,
  Code2,
  BotMessageSquare,
  Sparkles,
  ArrowRight,
  Plus,
  Trash2,
  Clock,
} from "lucide-react";

export default function DashboardOverviewPage() {
  const { jobDescriptions, activeJob, setActiveJobId, deleteJobDescription, setIsCreateModalOpen } = useWorkspace();
  const { metrics, skillsBreakdown, recentActivity } = MOCK_DASHBOARD_DATA;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Active Target JD Spotlight */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/40 via-slate-900 to-purple-950/30 p-6 md:p-8 backdrop-blur-xl shadow-xl shadow-indigo-950/20">
        <div className="absolute right-0 top-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Target Job Focus Active
            </div>
            
            {activeJob ? (
              <>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                  {activeJob.title}
                </h1>
                <p className="text-sm text-slate-300 flex items-center gap-2">
                  <span className="font-semibold text-indigo-400">{activeJob.company}</span>
                  <span>•</span>
                  <span>{activeJob.location || "Remote"}</span>
                  <span>•</span>
                  <span className="text-emerald-400">{activeJob.seniority_level}</span>
                </p>
                <div className="pt-2 flex flex-wrap gap-1.5">
                  {(Array.isArray(activeJob.parsed_skills) ? activeJob.parsed_skills : []).slice(0, 6).map((skill, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 border border-slate-700/60"
                    >
                      {String(skill)}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div>
                <h1 className="text-2xl font-bold text-white">Welcome to InterviewOS</h1>
                <p className="text-sm text-slate-400">
                  Add your first target Job Description to calibrate your prep engine.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
            <Link href="/resumes">
              <Button size="sm" variant="glow" className="w-full justify-between">
                <span>Analyze Resume vs JD</span>
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
            <Link href="/practice">
              <Button size="sm" variant="secondary" className="w-full justify-between">
                <span>Practice Technical Qs</span>
                <Code2 className="h-4 w-4 ml-2" />
              </Button>
            </Link>
            <Link href="/interviews">
              <Button size="sm" variant="outline" className="w-full justify-between">
                <span>Launch Mock Interview</span>
                <BotMessageSquare className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Active Target JDs"
          value={jobDescriptions.length}
          subtitle="Workspace roles configured"
          icon={Briefcase}
          iconColor="text-indigo-400 bg-indigo-500/10 border-indigo-500/20"
        />
        <MetricCard
          title="Resumes Analyzed"
          value={metrics.resumesAnalyzed}
          subtitle="Across targeted companies"
          icon={FileCheck2}
          iconColor="text-sky-400 bg-sky-500/10 border-sky-500/20"
        />
        <MetricCard
          title="Practice Problems Solved"
          value={metrics.questionsPracticed}
          subtitle="DSA, SQL, System Design"
          change="+6 this week"
          changeType="positive"
          icon={Code2}
          iconColor="text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
        />
        <MetricCard
          title="Mock Interviews"
          value={metrics.interviewsCompleted}
          subtitle="Average score: 82%"
          change="Top 15%"
          changeType="positive"
          icon={BotMessageSquare}
          iconColor="text-purple-400 bg-purple-500/10 border-purple-500/20"
        />
      </div>

      {/* Main Grid: Saved JDs & Skill Readiness Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Saved JDs Workspace List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white tracking-tight">
                Target Job Workspaces
              </h2>
              <p className="text-xs text-slate-400">
                Switch workspaces to align interview questions and resume checks.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add JD</span>
            </Button>
          </div>

          <div className="space-y-3">
            {jobDescriptions.map((job) => {
              const isActive = activeJob?.id === job.id;

              return (
                <div
                  key={job.id}
                  onClick={() => setActiveJobId(job.id)}
                  className={`group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 transition-all cursor-pointer ${
                    isActive
                      ? "border-indigo-500/60 bg-indigo-950/20 shadow-md shadow-indigo-950/30"
                      : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900/80"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">
                        {job.title}
                      </span>
                      {isActive && (
                        <Badge variant="indigo" className="text-[10px]">
                          Active Target
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-medium text-slate-300">{job.company}</span>
                      <span>•</span>
                      <span>{job.location || "Remote"}</span>
                      <span>•</span>
                      <span className="text-emerald-400">{job.seniority_level}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant={isActive ? "default" : "secondary"}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveJobId(job.id);
                      }}
                      className="text-xs h-8"
                    >
                      {isActive ? "Selected" : "Select Target"}
                    </Button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete workspace for "${job.title}"?`)) {
                          deleteJobDescription(job.id);
                        }
                      }}
                      title="Delete JD"
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Skill Readiness Radar / Progress */}
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white tracking-tight">
              Skill Readiness Breakdown
            </h2>
            <p className="text-xs text-slate-400">
              Evaluated against active target requirements.
            </p>
          </div>

          <Card>
            <CardContent className="p-4 space-y-4">
              {skillsBreakdown.map((item, index) => (
                <div key={index} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{item.skill}</span>
                    <span className="font-bold text-white">{item.score}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.score >= 80
                          ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                          : item.score >= 65
                          ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                          : "bg-gradient-to-r from-rose-500 to-orange-400"
                      }`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                </div>
              ))}

              <div className="pt-2 border-t border-slate-800/80">
                <Link href="/practice" className="w-full">
                  <Button size="sm" variant="outline" className="w-full text-xs">
                    Strengthen Weak Competencies
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity Timeline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent Preparation Activity</CardTitle>
              <CardDescription>Track sessions, resume evaluations, and practice problems.</CardDescription>
            </div>
            <Clock className="h-4 w-4 text-slate-500" />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentActivity.map((act) => (
            <div
              key={act.id}
              className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800/60 text-xs"
            >
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-indigo-400" />
                <div>
                  <p className="font-medium text-slate-200">{act.title}</p>
                  <p className="text-[11px] text-slate-500">{act.timestamp}</p>
                </div>
              </div>
              <Badge variant="secondary" className="text-[10px]">
                {act.badgeText}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
