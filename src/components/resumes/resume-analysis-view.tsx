"use client";

import * as React from "react";
import { StoredAnalysisItem } from "@/types/resume-analysis";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  FileText,
  Copy,
  Check,
  Trash2,
  Quote,
  ShieldCheck,
} from "lucide-react";

interface ResumeAnalysisViewProps {
  analysis: StoredAnalysisItem;
  onDelete: (id: string) => void;
  onRerun?: () => void;
}

export function ResumeAnalysisView({
  analysis,
  onDelete,
  onRerun,
}: ResumeAnalysisViewProps) {
  const [copiedIndex, setCopiedIndex] = React.useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getScoreVariant = (score: number): {
    badge: "success" | "indigo" | "warning";
    text: string;
    bgRing: string;
    description: string;
  } => {
    if (score >= 80) {
      return {
        badge: "success",
        text: "Strong Match",
        bgRing: "text-emerald-500",
        description: "Resume strongly demonstrates core proficiencies required for this role.",
      };
    }
    if (score >= 60) {
      return {
        badge: "indigo",
        text: "Moderate Alignment",
        bgRing: "text-indigo-500",
        description: "Resume covers foundational skills but has notable unevidenced requirements.",
      };
    }
    return {
      badge: "warning",
      text: "Needs Reinforcement",
      bgRing: "text-amber-500",
      description: "Significant target requirements lack documented evidence on this resume.",
    };
  };

  const scoreMeta = getScoreVariant(analysis.match_score);

  return (
    <Card className="border-slate-800 bg-slate-900/60 shadow-xl overflow-hidden">
      {/* Top Header & Score Overview */}
      <CardHeader className="border-b border-slate-800/80 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                <FileText className="h-4 w-4" />
                {analysis.resume_file_name || "Uploaded Resume"}
              </span>
              <span className="text-slate-600">&bull;</span>
              <span className="text-xs text-slate-400">
                Analyzed on {new Date(analysis.created_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <Badge variant={scoreMeta.badge} className="text-[11px] font-semibold">
                {scoreMeta.text}
              </Badge>
            </div>

            <CardTitle className="text-xl text-white font-bold">
              Target: {analysis.job_title || "Job Workspace"}{" "}
              <span className="text-slate-400 font-normal">at {analysis.job_company || "Target Company"}</span>
            </CardTitle>

            <CardDescription className="text-xs text-slate-300">
              {scoreMeta.description}
            </CardDescription>
          </div>

          {/* Match Score Display */}
          <div className="flex items-center gap-6 shrink-0 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4">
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
                  strokeDashoffset={213.6 - (213.6 * analysis.match_score) / 100}
                  strokeLinecap="round"
                  className={`${scoreMeta.bgRing} transition-all duration-1000 ease-out`}
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-white">{analysis.match_score}%</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Match</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-semibold text-white">Diagnostic Score</div>
              <div className="text-[11px] text-slate-400">
                {analysis.matching_skills?.length || 0} supported &bull; {analysis.missing_skills?.length || 0} missing
              </div>
              <div className="pt-1 flex items-center gap-2">
                {onRerun && (
                  <Button size="sm" variant="outline" onClick={onRerun} className="text-xs h-7 px-2.5">
                    <Sparkles className="h-3 w-3 mr-1 text-indigo-400" />
                    Re-run
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDelete(analysis.id)}
                  className="text-xs h-7 px-2 text-rose-400 hover:text-rose-300 hover:bg-rose-950/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <Tabs defaultValue="skills" className="w-full space-y-6">
          <TabsList className="bg-slate-950/80 border border-slate-800 p-1">
            <TabsTrigger value="skills" className="text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5 text-emerald-400" />
              Skill Match & Citations ({analysis.matching_skills?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="improvements" className="text-xs">
              <Sparkles className="h-3.5 w-3.5 mr-1.5 text-indigo-400" />
              Truthful Bullet Enhancer ({analysis.improvement_suggestions?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="questions" className="text-xs">
              <HelpCircle className="h-3.5 w-3.5 mr-1.5 text-amber-400" />
              Interview Questions ({analysis.generated_questions?.length || 0})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Skill Match & Citations */}
          <TabsContent value="skills" className="space-y-6 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Matching Skills with Evidence Quotes */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <CheckCircle2 className="h-4 w-4" />
                    Supported Requirements ({analysis.matching_skills?.length || 0})
                  </h4>
                  <span className="text-[11px] text-slate-500">Verified with resume citations</span>
                </div>

                <div className="space-y-2.5">
                  {analysis.matching_skills && analysis.matching_skills.length > 0 ? (
                    analysis.matching_skills.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-3.5 space-y-1.5 transition-all hover:border-emerald-500/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-emerald-300">
                            {item.skill}
                          </span>
                          <Badge
                            variant={item.relevance === "core" ? "success" : "outline"}
                            className="text-[9px] uppercase px-1.5 py-0"
                          >
                            {item.relevance}
                          </Badge>
                        </div>
                        {item.evidence_quote && (
                          <div className="flex items-start gap-1.5 text-[11px] text-slate-300 italic bg-slate-950/40 rounded-lg p-2 border border-slate-800/80">
                            <Quote className="h-3 w-3 text-emerald-400 shrink-0 mt-0.5" />
                            <span>&ldquo;{item.evidence_quote}&rdquo;</span>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-500 p-4 border border-dashed border-slate-800 rounded-xl text-center">
                      No matching requirements found.
                    </div>
                  )}
                </div>
              </div>

              {/* Missing Requirements with Anti-Hallucination Disclaimer */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <AlertTriangle className="h-4 w-4" />
                    Unevidenced Requirements ({analysis.missing_skills?.length || 0})
                  </h4>
                  <span className="text-[11px] text-slate-500">Missing from resume text</span>
                </div>

                <div className="space-y-2.5">
                  {analysis.missing_skills && analysis.missing_skills.length > 0 ? (
                    analysis.missing_skills.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-3.5 space-y-1.5 transition-all hover:border-amber-500/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-amber-300">
                            {item.skill}
                          </span>
                          <Badge
                            variant={item.importance === "must_have" ? "warning" : "outline"}
                            className="text-[9px] uppercase px-1.5 py-0"
                          >
                            {item.importance.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {item.note || "No explicit mention or evidence was identified in the resume text."}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-emerald-400 p-4 border border-emerald-500/20 bg-emerald-950/10 rounded-xl text-center">
                      All target JD requirements were identified on your resume.
                    </div>
                  )}
                </div>

                {/* Anti-hallucination note callout */}
                <div className="flex items-start gap-2 rounded-xl bg-slate-950/60 border border-slate-800 p-3 text-[11px] text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-slate-300">Truthful Analysis Policy:</strong> Absence of evidence does not mean you lack the skill. It only indicates the keyword or accomplishment is not documented on the uploaded file.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Truthful Bullet Enhancer */}
          <TabsContent value="improvements" className="space-y-4 animate-in fade-in duration-200">
            <div className="space-y-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Truthful Resume Revisions (Evidence-Grounded)
              </h4>
              <p className="text-xs text-slate-400">
                Rewrites existing resume bullets with technical ownership, active verbs, and architectural clarity without fabricating accomplishments.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              {analysis.improvement_suggestions && analysis.improvement_suggestions.length > 0 ? (
                analysis.improvement_suggestions.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
                  >
                    <div className="space-y-1.5">
                      <div className="text-[10px] uppercase font-bold text-rose-400 tracking-wider">
                        Original Document Bullet:
                      </div>
                      <p className="text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                        &ldquo;{item.original_bullet}&rdquo;
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Truthful High-Impact Revision:
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopy(item.truthful_revision, `bullet-${idx}`)}
                          className="h-6 text-[10px] px-2 text-slate-400 hover:text-white"
                        >
                          {copiedIndex === `bullet-${idx}` ? (
                            <>
                              <Check className="h-3 w-3 mr-1 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 mr-1" />
                              Copy
                            </>
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-white font-medium bg-emerald-950/10 border border-emerald-500/20 p-2.5 rounded-lg leading-relaxed">
                        &ldquo;{item.truthful_revision}&rdquo;
                      </p>
                    </div>

                    <div className="text-[11px] text-slate-400 bg-slate-900/30 p-2 rounded-lg border border-slate-800/50">
                      <strong className="text-slate-300">Why this improves impact:</strong> {item.impact_explanation}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 p-6 border border-dashed border-slate-800 rounded-xl text-center">
                  No bullet improvements available for this file.
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 3: Likely Interview Questions */}
          <TabsContent value="questions" className="space-y-4 animate-in fade-in duration-200">
            <div className="space-y-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
                Probable Interview Questions (Grounded in Resume Claims)
              </h4>
              <p className="text-xs text-slate-400">
                Targeted technical prompts derived from systems cited on your resume and JD requirements.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {analysis.generated_questions && analysis.generated_questions.length > 0 ? (
                analysis.generated_questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="indigo" className="text-[10px]">
                          {q.topic}
                        </Badge>
                        <Badge
                          variant={q.difficulty === "hard" ? "danger" : "warning"}
                          className="text-[9px] uppercase"
                        >
                          {q.difficulty}
                        </Badge>
                      </div>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleCopy(q.question, `q-${idx}`)}
                        className="h-6 text-[10px] px-2 text-slate-400 hover:text-white"
                      >
                        {copiedIndex === `q-${idx}` ? (
                          <>
                            <Check className="h-3 w-3 mr-1 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3 mr-1" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>

                    <p className="text-xs text-white font-medium leading-relaxed">
                      &ldquo;{q.question}&rdquo;
                    </p>

                    <p className="text-[11px] text-slate-400 italic">
                      <strong className="text-slate-300 not-italic">Interviewer Rationale:</strong> {q.rationale}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 p-6 border border-dashed border-slate-800 rounded-xl text-center">
                  No interview questions generated yet.
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
