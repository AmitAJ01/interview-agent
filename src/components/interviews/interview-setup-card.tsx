"use client";

import * as React from "react";
import { JobDescription } from "@/types/database";
import { StoredAnalysisItem } from "@/types/resume-analysis";
import {
  CreateInterviewSessionInput,
  InterviewType,
  InterviewDifficulty,
  InterviewPlan,
  InterviewerPersona,
} from "@/types/interview";
import { buildInterviewPlan } from "@/lib/interview-engine";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BotMessageSquare,
  Play,
  Clock,
  Sparkles,
  FileText,
  Layers,
  Cpu,
  Code2,
  Users,
  CheckCircle2,
  Loader2,
  Briefcase,
  HeartHandshake,
  ShieldAlert,
} from "lucide-react";

interface InterviewSetupCardProps {
  activeJob: JobDescription;
  resumeAnalyses: StoredAnalysisItem[];
  onStartSession: (input: CreateInterviewSessionInput) => Promise<void>;
  isStarting: boolean;
}

export function InterviewSetupCard({
  activeJob,
  resumeAnalyses,
  onStartSession,
  isStarting,
}: InterviewSetupCardProps) {
  const [interviewType, setInterviewType] = React.useState<InterviewType>("mixed");
  const [persona, setPersona] = React.useState<InterviewerPersona>("realistic_sde");
  const [durationMins, setDurationMins] = React.useState<number>(25);
  const [difficulty, setDifficulty] = React.useState<InterviewDifficulty>("medium");
  const [selectedResumeAnalysisId, setSelectedResumeAnalysisId] = React.useState<string>(
    resumeAnalyses[0]?.id || ""
  );

  // Computed preview plan
  const previewPlan: InterviewPlan = React.useMemo(() => {
    return buildInterviewPlan(activeJob, {
      job_id: activeJob.id,
      interview_type: interviewType,
      target_duration_mins: durationMins,
      difficulty,
      resume_analysis_id: selectedResumeAnalysisId || undefined,
      interviewer_persona: persona,
    });
  }, [activeJob, interviewType, persona, durationMins, difficulty, selectedResumeAnalysisId]);

  const handleStart = async () => {
    await onStartSession({
      job_id: activeJob.id,
      interview_type: interviewType,
      target_duration_mins: durationMins,
      difficulty,
      resume_analysis_id: selectedResumeAnalysisId || undefined,
      interviewer_persona: persona,
    });
  };

  const typesList: Array<{ id: InterviewType; label: string; desc: string; icon: React.ReactNode }> = [
    {
      id: "mixed",
      label: "Full Technical Loop",
      desc: "Comprehensive mix of systems, core CS fundamentals, and architectural edge cases",
      icon: <Layers className="h-4 w-4 text-indigo-400" />,
    },
    {
      id: "system_design",
      label: "System Design & Arch",
      desc: "Storage layers, distributed locks, database indexing, and failover design",
      icon: <Cpu className="h-4 w-4 text-amber-400" />,
    },
    {
      id: "technical",
      label: "Core CS Fundamentals",
      desc: "Operating systems, concurrency, DBMS transactions, and networking protocols",
      icon: <Code2 className="h-4 w-4 text-sky-400" />,
    },
    {
      id: "behavioral",
      label: "Resume & Project Deep Dive",
      desc: "Probing specific claims, architectural ownership, and technical leadership",
      icon: <Users className="h-4 w-4 text-emerald-400" />,
    },
  ];

  const personasList: Array<{
    id: InterviewerPersona;
    title: string;
    tag: string;
    tagColor: string;
    tagline: string;
    description: string;
    hints: string;
    rigor: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "realistic_sde",
      title: "Realistic SDE",
      tag: "Balanced",
      tagColor: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
      tagline: "Professional, neutral & trade-off focused",
      description: "Probes asymptotic bounds, design trade-offs, and edge cases. No empty praise.",
      hints: "Low",
      rigor: "Balanced",
      icon: <Briefcase className="h-4 w-4 text-indigo-400" />,
    },
    {
      id: "friendly_mentor",
      title: "Friendly Mentor",
      tag: "Supportive",
      tagColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      tagline: "Encouraging, educational & hint-oriented",
      description: "Validates sound intuition, clarifies misconceptions, and provides progressive hints when stuck.",
      hints: "High",
      rigor: "Supportive",
      icon: <HeartHandshake className="h-4 w-4 text-emerald-400" />,
    },
    {
      id: "strict_senior",
      title: "Strict Senior",
      tag: "Bar Raiser",
      tagColor: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      tagline: "Direct, skeptical & production-hardened",
      description: "Challenges unproven assumptions, demands counterexamples, and scrutinizes failure invariants.",
      hints: "None",
      rigor: "Strict",
      icon: <ShieldAlert className="h-4 w-4 text-amber-400" />,
    },
  ];

  return (
    <Card className="border-indigo-500/30 bg-gradient-to-br from-indigo-950/20 via-slate-900 to-slate-900/90 shadow-xl overflow-hidden">
      <CardHeader className="p-6 border-b border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="indigo" className="text-[10px]">
                Autonomous Agent Setup
              </Badge>
              <span className="text-xs text-slate-400">
                Calibrated for <strong className="text-white font-medium">{activeJob.title}</strong> at {activeJob.company}
              </span>
            </div>
            <CardTitle className="text-xl text-white font-bold">
              Configure Your Mock Interview Simulation
            </CardTitle>
            <CardDescription className="text-xs text-slate-300">
              The AI interviewer will dynamically guide the conversation, test edge cases, and evaluate your technical reasoning.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
            <BotMessageSquare className="h-5 w-5 text-indigo-400" />
            <div className="text-left text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Interviewer</span>
              <span className="font-semibold text-white truncate max-w-[180px] block">
                {previewPlan.persona}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Row 1: Interview Type Picker */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            1. Select Interview Focus & Format
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {typesList.map((t) => (
              <div
                key={t.id}
                onClick={() => setInterviewType(t.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  interviewType === t.id
                    ? "border-indigo-500 bg-indigo-950/30 text-white shadow-md shadow-indigo-500/10"
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  {t.icon}
                  <span className="text-xs font-semibold text-white">{t.label}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Row 2: Interviewer Persona Picker */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <BotMessageSquare className="h-3.5 w-3.5 text-indigo-400" />
              2. Select Interviewer Persona & Tone
            </label>
            <span className="text-[11px] text-slate-400">
              Configures speech demeanor, questioning style, hints & follow-up depth
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {personasList.map((p) => {
              const isSelected = persona === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setPersona(p.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-950/40 text-white shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/50"
                      : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        {p.icon}
                        {p.title}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium border ${p.tagColor}`}>
                        {p.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed font-medium">
                      {p.tagline}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                      {p.description}
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Hints: <strong className="text-slate-200">{p.hints}</strong></span>
                    <span>Rigor: <strong className="text-slate-200">{p.rigor}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Row 3: Duration, Difficulty & Resume Grounding */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            3. Duration, Seniority & Grounded Context
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Duration */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-400" />
                Duration ({previewPlan.total_turns} Turns)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[15, 25, 45].map((d) => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => setDurationMins(d)}
                    className={`py-2 text-xs rounded-xl border font-medium transition-all ${
                      durationMins === d
                        ? "border-indigo-500 bg-indigo-950/40 text-white font-bold"
                        : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {d}m
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Seniority Calibration
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as InterviewDifficulty[]).map((d) => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`py-2 text-xs rounded-xl border capitalize font-medium transition-all ${
                      difficulty === d
                        ? "border-indigo-500 bg-indigo-950/40 text-white font-bold"
                        : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Resume Grounding */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-indigo-400" />
                Grounded Resume Analysis
              </label>
              <select
                aria-label="Select Resume Analysis for Grounding"
                value={selectedResumeAnalysisId}
                onChange={(e) => setSelectedResumeAnalysisId(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                <option value="">None (Standard Role Profile)</option>
                {resumeAnalyses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.resume_file_name || "Resume Analysis"} ({a.match_score}% match)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Interview Plan Preview */}
        <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2.5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Calibrated Session Agenda Preview ({previewPlan.steps.length} Stages)
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1 text-xs">
            {previewPlan.steps.map((st) => (
              <div
                key={st.step_number}
                className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-indigo-300 font-semibold text-[11px]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Stage {st.step_number}: {st.stage_name}</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">{st.focus_area}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Start Action CTA */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <span className="text-xs text-slate-400">
            Interactive text-based interview with automatic scoring upon completion.
          </span>

          <Button
            size="sm"
            variant="glow"
            disabled={isStarting}
            onClick={handleStart}
            className="text-xs font-semibold px-5"
          >
            {isStarting ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Initializing Agent...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current mr-1.5" />
                Start Interview Session
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
