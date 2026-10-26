"use client";

import * as React from "react";
import { PracticeQuestion, PracticeAttemptRecord, SubmitAttemptInput } from "@/types/practice";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Sparkles,
  FileCode,
  ShieldAlert,
  Send,
  RotateCcw,
  BookOpen,
} from "lucide-react";

interface PracticeQuestionModalProps {
  question: PracticeQuestion | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitAttempt: (input: SubmitAttemptInput, q: PracticeQuestion) => Promise<PracticeAttemptRecord | null>;
}

export function PracticeQuestionModal({
  question,
  isOpen,
  onClose,
  onSubmitAttempt,
}: PracticeQuestionModalProps) {
  if (!question || !isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden"
    >
      <PracticeQuestionContent
        key={question.id}
        question={question}
        onClose={onClose}
        onSubmitAttempt={onSubmitAttempt}
      />
    </Modal>
  );
}

function PracticeQuestionContent({
  question,
  onClose,
  onSubmitAttempt,
}: {
  question: PracticeQuestion;
  onClose: () => void;
  onSubmitAttempt: (input: SubmitAttemptInput, q: PracticeQuestion) => Promise<PracticeAttemptRecord | null>;
}) {
  const [activeTab, setActiveTab] = React.useState<"problem" | "workspace" | "solution">("problem");

  const initialLang: "typescript" | "python" | "sql" =
    question.category === "sql" ? "sql" : "typescript";
  const [selectedLanguage, setSelectedLanguage] =
    React.useState<"typescript" | "python" | "sql">(initialLang);

  const initialCode = question.starter_code
    ? question.starter_code[initialLang] ||
      question.starter_code.typescript ||
      question.starter_code.python ||
      ""
    : "";
  const [codeAnswer, setCodeAnswer] = React.useState<string>(initialCode);
  const [selfRating, setSelfRating] =
    React.useState<"passed" | "partially_passed" | "failed">("passed");

  const [selectedOption, setSelectedOption] = React.useState<string>("");
  const [conceptualAnswer, setConceptualAnswer] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedAttempt, setSubmittedAttempt] = React.useState<PracticeAttemptRecord | null>(null);
  const [revealedHints, setRevealedHints] = React.useState<number>(0);

  const handleLanguageChange = (lang: "typescript" | "python" | "sql") => {
    setSelectedLanguage(lang);
    if (question.starter_code && question.starter_code[lang]) {
      setCodeAnswer(question.starter_code[lang]);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      let finalSubmission = "";
      if (question.question_type === "mcq") {
        finalSubmission = selectedOption;
      } else if (question.question_type === "coding") {
        finalSubmission = codeAnswer;
      } else {
        finalSubmission = conceptualAnswer;
      }

      const input: SubmitAttemptInput = {
        question_id: question.id,
        code_or_answer: finalSubmission,
        self_rating: question.question_type === "coding" ? selfRating : undefined,
      };

      const result = await onSubmitAttempt(input, question);
      if (result) {
        setSubmittedAttempt(result);
        setActiveTab("solution");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = () => {
    setSubmittedAttempt(null);
    setActiveTab("workspace");
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case "easy":
        return <Badge variant="success" className="text-[10px] uppercase">Easy</Badge>;
      case "medium":
        return <Badge variant="warning" className="text-[10px] uppercase">Medium</Badge>;
      case "hard":
        return <Badge variant="danger" className="text-[10px] uppercase">Hard</Badge>;
      default:
        return null;
    }
  };

  return (
    <>
      {/* Modal Top Bar */}
      <div className="p-6 border-b border-slate-800 bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
          <div className="flex items-center gap-2">
            {getDifficultyBadge(question.difficulty)}
            <Badge variant="indigo" className="text-[10px] uppercase">
              {question.category.replace("_", " ")}
            </Badge>
            <Badge variant="outline" className="text-[10px] uppercase">
              {question.question_type}
            </Badge>
            {question.is_ai_generated ? (
              <span className="flex items-center gap-1 text-[11px] text-indigo-400 font-medium">
                <Sparkles className="h-3 w-3" />
                {question.source_label}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">
                {question.source_label || "Deterministic Question Bank"}
              </span>
            )}
          </div>
        </div>

        <h2 className="text-lg font-bold text-white mt-2 pr-6">{question.title}</h2>
      </div>

      {/* Tabs navigation */}
      <div className="border-b border-slate-800 px-6 bg-slate-950/40">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "problem" | "workspace" | "solution")}
          className="w-full"
        >
          <TabsList className="bg-transparent border-0 p-0 h-11 gap-4">
            <TabsTrigger
              value="problem"
              className="text-xs data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none pb-2.5"
            >
              Problem Statement
            </TabsTrigger>
            <TabsTrigger
              value="workspace"
              className="text-xs data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none pb-2.5"
            >
              Workspace & Submit
            </TabsTrigger>
            <TabsTrigger
              value="solution"
              className="text-xs data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none pb-2.5"
            >
              Solution & Feedback {submittedAttempt ? "(Evaluated)" : ""}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* TAB 1: Problem Statement */}
        {activeTab === "problem" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Description */}
            <div className="prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
              {question.prompt}
            </div>

            {/* Constraints */}
            {question.constraints && question.constraints.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Constraints & Bounds
                </h4>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                  {question.constraints.map((c, i) => (
                    <li key={i} className="font-mono text-[11px] text-slate-300">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Examples */}
            {question.examples && question.examples.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Example Scenarios
                </h4>
                {question.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2 text-xs"
                  >
                    <div className="font-mono text-[11px] text-slate-300">
                      <strong className="text-indigo-400 font-sans">Input: </strong> {ex.input}
                    </div>
                    <div className="font-mono text-[11px] text-emerald-300">
                      <strong className="text-emerald-400 font-sans">Output: </strong> {ex.output}
                    </div>
                    {ex.explanation && (
                      <p className="text-[11px] text-slate-400 italic">{ex.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Progressive Hints */}
            {question.hints && question.hints.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                    Progressive Hints ({revealedHints}/{question.hints.length})
                  </h4>

                  {revealedHints < question.hints.length && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRevealedHints((r) => r + 1)}
                      className="text-[11px] h-7 px-2.5"
                    >
                      Reveal Next Hint
                    </Button>
                  )}
                </div>

                {revealedHints > 0 && (
                  <div className="space-y-2">
                    {question.hints.slice(0, revealedHints).map((hint, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-200"
                      >
                        <span className="font-bold text-amber-400">Hint {i + 1}:</span>
                        <span>{hint}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-slate-800">
              <Button size="sm" variant="glow" onClick={() => setActiveTab("workspace")}>
                Go to Workspace &rarr;
              </Button>
            </div>
          </div>
        )}

        {/* TAB 2: Workspace & Input */}
        {activeTab === "workspace" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* 1. MCQ Form */}
            {question.question_type === "mcq" && (
              <div className="space-y-4">
                <p className="text-xs text-slate-300 font-medium">
                  Select the most accurate option below:
                </p>

                <div className="space-y-2.5">
                  {question.mcq_options?.map((opt) => {
                    const isSelected = selectedOption === opt.id;
                    return (
                      <div
                        key={opt.id}
                        onClick={() => setSelectedOption(opt.id)}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? "border-indigo-500 bg-indigo-950/20 text-white"
                            : "border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs font-bold shrink-0 mt-0.5 ${
                            isSelected
                              ? "border-indigo-400 bg-indigo-600 text-white"
                              : "border-slate-700 text-slate-400"
                          }`}
                        >
                          {opt.id}
                        </div>
                        <span className="text-xs leading-relaxed">{opt.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Coding Workspace */}
            {question.question_type === "coding" && (
              <div className="space-y-4">
                {/* Security execution notice */}
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                  <ShieldAlert className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-slate-300">Self-Verification Mode:</strong> For security, code execution is isolated from host servers. Write and test your solution, then compare against the reference solution and benchmark your time/space complexity.
                  </p>
                </div>

                {/* Editor Top Bar */}
                <div className="flex items-center justify-between gap-3 p-2 bg-slate-950 border border-slate-800 rounded-t-xl">
                  <div className="flex items-center gap-2">
                    <FileCode className="h-4 w-4 text-indigo-400" />
                    <select
                      aria-label="Select Programming Language"
                      value={selectedLanguage}
                      onChange={(e) =>
                        handleLanguageChange(e.target.value as "typescript" | "python" | "sql")
                      }
                      className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-2 py-1 cursor-pointer focus:outline-none"
                    >
                      <option value="typescript">TypeScript</option>
                      <option value="python">Python</option>
                      <option value="sql">SQL</option>
                    </select>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (question.starter_code && question.starter_code[selectedLanguage]) {
                        setCodeAnswer(question.starter_code[selectedLanguage]);
                      }
                    }}
                    className="h-6 text-[10px] text-slate-400 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Reset to Starter Code
                  </Button>
                </div>

                {/* Code Editor Textarea */}
                <div className="relative">
                  <textarea
                    rows={12}
                    value={codeAnswer}
                    onChange={(e) => setCodeAnswer(e.target.value)}
                    placeholder="// Write your solution here..."
                    className="w-full font-mono text-xs text-slate-100 bg-slate-950 border border-t-0 border-slate-800 rounded-b-xl p-4 focus:outline-none focus:border-indigo-500 resize-y leading-relaxed"
                    spellCheck={false}
                  />
                </div>

                {/* Self-Rating evaluation dropdown */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-800 bg-slate-900/40 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-white">Self-Verification Assessment</span>
                    <p className="text-[11px] text-slate-400">
                      Did your implementation satisfy all constraints and edge cases?
                    </p>
                  </div>

                  <select
                    aria-label="Self-Verification Rating"
                    value={selfRating}
                    onChange={(e) =>
                      setSelfRating(e.target.value as "passed" | "partially_passed" | "failed")
                    }
                    className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none cursor-pointer"
                  >
                    <option value="passed">Passed (Satisfies all constraints & tests)</option>
                    <option value="partially_passed">Partially Solved (Minor edge cases unhandled)</option>
                    <option value="failed">Need to Revisit (Struggled with core logic)</option>
                  </select>
                </div>
              </div>
            )}

            {/* 3. Conceptual Workspace */}
            {question.question_type === "conceptual" && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-white">Your Technical Explanation</h4>
                  <p className="text-[11px] text-slate-400">
                    Articulate your architectural reasoning, component interactions, and trade-offs. Responses are evaluated on key technical concepts.
                  </p>
                </div>

                <textarea
                  rows={9}
                  value={conceptualAnswer}
                  onChange={(e) => setConceptualAnswer(e.target.value)}
                  placeholder="Detail your architectural sequence, trade-offs, and failure mode mitigation..."
                  className="w-full text-xs text-slate-100 bg-slate-950 border border-slate-800 rounded-xl p-4 focus:outline-none focus:border-indigo-500 leading-relaxed"
                />

                <div className="text-[11px] text-slate-500 text-right">
                  {conceptualAnswer.trim().split(/\s+/).filter(Boolean).length} words
                </div>
              </div>
            )}

            {/* Submission CTA */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <Button size="sm" variant="ghost" onClick={() => setActiveTab("problem")}>
                &larr; Back to Problem
              </Button>

              <Button
                size="sm"
                variant="glow"
                disabled={
                  isSubmitting ||
                  (question.question_type === "mcq" && !selectedOption) ||
                  (question.question_type === "coding" && !codeAnswer.trim()) ||
                  (question.question_type === "conceptual" && !conceptualAnswer.trim())
                }
                onClick={handleSubmit}
              >
                <Send className="h-3.5 w-3.5 mr-1.5" />
                {isSubmitting ? "Submitting Attempt..." : "Submit for Evaluation"}
              </Button>
            </div>
          </div>
        )}

        {/* TAB 3: Solution & Feedback */}
        {activeTab === "solution" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Feedback Banner if submitted */}
            {submittedAttempt && (
              <div
                className={`p-4 rounded-xl border space-y-2.5 ${
                  submittedAttempt.status === "passed"
                    ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-200"
                    : submittedAttempt.status === "partially_passed"
                    ? "bg-amber-950/20 border-amber-500/30 text-amber-200"
                    : "bg-rose-950/20 border-rose-500/30 text-rose-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {submittedAttempt.status === "passed" ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-400" />
                    )}
                    <span className="text-sm font-bold capitalize">
                      Attempt {submittedAttempt.status.replace("_", " ")}
                    </span>
                  </div>
                  <Badge
                    variant={submittedAttempt.status === "passed" ? "success" : "warning"}
                    className="text-xs"
                  >
                    Score: {submittedAttempt.score} pts
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed">
                  {submittedAttempt.ai_feedback?.summary || "Attempt submitted successfully."}
                </p>

                {/* Covered Concepts */}
                {submittedAttempt.ai_feedback?.key_concepts_covered && (
                  <div className="pt-1">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                      Key Concepts Covered:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {submittedAttempt.ai_feedback.key_concepts_covered.map((c, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] border border-emerald-500/20"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missed Concepts */}
                {submittedAttempt.ai_feedback?.key_concepts_missed && (
                  <div className="pt-1">
                    <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                      Areas to Reinforce:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {submittedAttempt.ai_feedback.key_concepts_missed.map((c, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px] border border-amber-500/20"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Official Solution Explanation */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Comprehensive Solution & Trade-offs
              </h4>

              <div className="prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800 whitespace-pre-wrap font-sans">
                {question.solution_explanation}
              </div>

              {/* Source-Grounded Knowledge Base Connection */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-800/40 text-xs">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-indigo-400 shrink-0" />
                  <span className="text-slate-300">
                    Dive into authoritative benchmarks for this topic in our Curated Knowledge Base.
                  </span>
                </div>
                <Link
                  href="/knowledge"
                  className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 shrink-0 ml-2"
                >
                  <span>Explore Sources</span>
                  <span>&rarr;</span>
                </Link>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <Button size="sm" variant="outline" onClick={handleRetry}>
                <RotateCcw className="h-3 w-3 mr-1.5" />
                Practice Again
              </Button>

              <Button size="sm" variant="default" onClick={onClose}>
                Done & Return to Hub
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
