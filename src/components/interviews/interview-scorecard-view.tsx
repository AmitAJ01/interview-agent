"use client";

import * as React from "react";
import Link from "next/link";
import { InterviewSessionRecord } from "@/types/interview";
import { getPersonaDefinition } from "@/lib/interviews/persona-config";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  BookOpen,
  ArrowRight,
  RotateCcw,
  BotMessageSquare,
  User,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface InterviewScorecardViewProps {
  session: InterviewSessionRecord;
  onResetToSetup: () => void;
}

export function InterviewScorecardView({
  session,
  onResetToSetup,
}: InterviewScorecardViewProps) {
  const [showFullTranscript, setShowFullTranscript] = React.useState(false);
  const report = session.report;

  const personaKey = session.interviewer_persona || session.interview_plan?.interviewer_persona || "realistic_sde";
  const personaDef = getPersonaDefinition(personaKey);

  if (!report) {
    return (
      <Card className="p-8 text-center border-slate-800 space-y-4">
        <AlertTriangle className="h-8 w-8 mx-auto text-amber-400" />
        <h3 className="text-base font-semibold text-white">Interview Concluded Early</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          This session was ended before reaching the final round. A full evaluation scorecard requires completing all interview stages.
        </p>
        <Button size="sm" variant="default" onClick={onResetToSetup}>
          Start New Simulation
        </Button>
      </Card>
    );
  }

  const getVerdictVariant = (
    verdict: string
  ): { variant: "success" | "indigo" | "warning" | "danger"; ring: string } => {
    switch (verdict) {
      case "Strong Hire":
        return { variant: "success", ring: "text-emerald-500" };
      case "Hire":
        return { variant: "indigo", ring: "text-indigo-500" };
      case "Leaning Hire":
        return { variant: "warning", ring: "text-amber-500" };
      default:
        return { variant: "danger", ring: "text-rose-500" };
    }
  };

  const verdictMeta = getVerdictVariant(report.verdict);

  const competencyList = [
    {
      name: "Technical Accuracy",
      score: report.category_scores.technical_accuracy,
      desc: "Correctness of algorithmic mechanics, protocols, and data models",
    },
    {
      name: "System Architecture",
      score: report.category_scores.system_architecture,
      desc: "Storage trade-offs, concurrency handling, and distributed failovers",
    },
    {
      name: "Problem Solving",
      score: report.category_scores.problem_solving,
      desc: "Structured decomposition and handling of edge constraints",
    },
    {
      name: "Communication Clarity",
      score: report.category_scores.communication_clarity,
      desc: "Precision of terminology and clear technical explanation",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner Card */}
      <Card className="border-indigo-500/30 bg-gradient-to-br from-indigo-950/30 via-slate-900 to-slate-900 shadow-xl overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-800/80">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={verdictMeta.variant} className="text-xs font-bold uppercase tracking-wider">
                  {report.verdict}
                </Badge>
                <span className="text-slate-600">&bull;</span>
                <span className="text-xs text-slate-400">
                  Completed on{" "}
                  {new Date(session.completed_at || session.created_at).toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric", year: "numeric" }
                  )}
                </span>
                <span className="text-slate-600">&bull;</span>
                <span className="text-xs text-indigo-400 font-medium">
                  {session.interview_type.toUpperCase().replace("_", " ")} Round
                </span>
              </div>

              <CardTitle className="text-2xl text-white font-bold">
                Performance Scorecard: {session.job_title}{" "}
                <span className="text-slate-400 font-normal">at {session.job_company}</span>
              </CardTitle>

              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-300">
                <span>Interviewer Persona:</span>
                <strong className="text-white">{session.interview_plan.persona}</strong>
                <Badge className={`text-[10px] ${personaDef.badgeColor}`}>
                  {personaDef.shortTitle}
                </Badge>
                <span className="text-slate-600">&bull;</span>
                <span>{session.turns?.length || 0} transcript turns evaluated</span>
              </div>
            </div>

            {/* Overall Score Circle */}
            <div className="flex items-center gap-6 shrink-0 bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
              <div className="relative flex items-center justify-center">
                <svg className="h-20 w-20 transform -rotate-90">
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-slate-800"
                    fill="transparent"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeDasharray={213.6}
                    strokeDashoffset={213.6 - (213.6 * report.overall_score) / 100}
                    strokeLinecap="round"
                    className={`${verdictMeta.ring} transition-all duration-1000 ease-out`}
                    fill="transparent"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-white">{report.overall_score}</span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                    Score
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-semibold text-white">Bar Raiser Evaluation</div>
                <div className="text-[11px] text-slate-400">{report.verdict} Recommendation</div>
                <div className="pt-1 flex gap-2">
                  <Button size="sm" variant="outline" onClick={onResetToSetup} className="h-7 text-xs px-2.5">
                    <RotateCcw className="h-3 w-3 mr-1" />
                    New Session
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Executive Summary */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              Executive Debrief Summary
            </h4>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
              {report.executive_summary}
            </div>
          </div>

          {/* 4 Competency Bars */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-indigo-400" />
              Competency Breakdown
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {competencyList.map((comp) => (
                <div
                  key={comp.name}
                  className="p-3.5 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{comp.name}</span>
                    <span className="font-bold text-indigo-400">{comp.score}/100</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-500 h-1.5 rounded-full"
                      style={{ width: `${comp.score}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">{comp.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths & Improvement Areas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Strengths */}
            <div className="p-4 rounded-xl bg-emerald-950/10 border border-emerald-500/20 space-y-2.5">
              <h4 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                <CheckCircle2 className="h-4 w-4" />
                Demonstrated Strengths
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {report.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400">&bull;</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Improvement Areas */}
            <div className="p-4 rounded-xl bg-amber-950/10 border border-amber-500/20 space-y-2.5">
              <h4 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                <AlertTriangle className="h-4 w-4" />
                Areas for Reinforcement
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {report.improvement_areas.map((area, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400">&bull;</span>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Practice Topics */}
          {report.recommended_practice_topics && report.recommended_practice_topics.length > 0 && (
            <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-indigo-400" />
                  Recommended Practice Topics for {session.job_title}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {report.recommended_practice_topics.map((topic, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 text-[11px] border border-indigo-500/20"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <Link href="/practice">
                <Button size="sm" variant="glow" className="text-xs shrink-0">
                  <span>Drill in Practice Hub</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>
            </div>
          )}

          {/* Transparency Disclaimer */}
          <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
            <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
            <p>
              <strong>Training Evaluation Notice:</strong> This report is synthesized by an automated AI agent for candidate self-preparation. Scores and feedback are estimations and do not represent formal hiring decisions by {session.job_company || "the target company"}.
            </p>
          </div>

          {/* Full Transcript Accordion */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowFullTranscript((prev) => !prev)}
              className="flex items-center justify-between w-full text-xs font-semibold text-slate-400 hover:text-white py-1 transition-colors"
            >
              <span>Inspect Full Transcript ({session.turns?.length || 0} Turns)</span>
              {showFullTranscript ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showFullTranscript && (
              <div className="space-y-3 pt-2 max-h-96 overflow-y-auto pr-1">
                {session.turns?.map((t) => {
                  const isAgent = t.speaker === "agent";
                  return (
                    <div
                      key={t.id}
                      className={`p-3 rounded-xl text-xs space-y-1 ${
                        isAgent
                          ? "bg-slate-950 border border-slate-800 text-slate-300"
                          : "bg-indigo-950/20 border border-indigo-500/20 text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-500">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isAgent ? (
                            <BotMessageSquare className="h-3 w-3 text-indigo-400" />
                          ) : (
                            <User className="h-3 w-3 text-emerald-400" />
                          )}
                          <span className="font-semibold uppercase tracking-wider">
                            {isAgent ? session.interview_plan.persona : "Candidate"}
                          </span>
                          <span>&bull;</span>
                          <span>Turn {t.turn_number}</span>
                          {isAgent && t.turn_evaluation?.action_selected && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                              {t.turn_evaluation.action_selected.replace("_", " ")}
                            </span>
                          )}
                        </div>
                        {isAgent && t.turn_evaluation?.score !== undefined && (
                          <span className="text-indigo-400 font-mono font-semibold">
                            Turn Score: {t.turn_evaluation.score}/100
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{t.content}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
