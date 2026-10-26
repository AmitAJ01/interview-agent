"use client";

import * as React from "react";
import { JobDescription } from "@/types/database";
import { GenerateQuestionInput, QuestionCategory, QuestionDifficulty, QuestionType } from "@/types/practice";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, Code2, Database, Cpu, Layers } from "lucide-react";

interface GenerateQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeJob: JobDescription | null;
  onGenerate: (input: GenerateQuestionInput) => Promise<void>;
  isGenerating: boolean;
}

export function GenerateQuestionModal({
  isOpen,
  onClose,
  activeJob,
  onGenerate,
  isGenerating,
}: GenerateQuestionModalProps) {
  const [category, setCategory] = React.useState<QuestionCategory>("dsa");
  const [difficulty, setDifficulty] = React.useState<QuestionDifficulty>("medium");
  const [questionType, setQuestionType] = React.useState<QuestionType>("coding");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob) return;

    await onGenerate({
      job_id: activeJob.id,
      category,
      difficulty,
      question_type: questionType,
    });
  };

  const categories: Array<{ id: QuestionCategory; label: string; icon: React.ReactNode }> = [
    { id: "dsa", label: "DSA & Algorithms", icon: <Code2 className="h-4 w-4 text-indigo-400" /> },
    { id: "core_cs", label: "Core CS (OS/DBMS/Net)", icon: <Cpu className="h-4 w-4 text-amber-400" /> },
    { id: "sql", label: "SQL & Relational DB", icon: <Database className="h-4 w-4 text-sky-400" /> },
    { id: "role_specific", label: "Role-Specific Systems", icon: <Layers className="h-4 w-4 text-emerald-400" /> },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Generate JD-Calibrated Practice Problem"
      description={`Synthesizes a realistic technical interview question calibrated to ${activeJob?.title || "your target role"} at ${activeJob?.company || "target company"}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-5 pt-3">
        {/* Category Selection */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Technical Category
          </label>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={`flex items-center gap-2 p-3 rounded-xl border text-xs text-left transition-all ${
                  category === c.id
                    ? "border-indigo-500 bg-indigo-950/20 text-white font-medium"
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {c.icon}
                <span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty Selection */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Target Difficulty
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["easy", "medium", "hard"] as QuestionDifficulty[]).map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setDifficulty(d)}
                className={`py-2 rounded-xl border text-xs capitalize text-center transition-all ${
                  difficulty === d
                    ? "border-indigo-500 bg-indigo-950/30 text-white font-semibold"
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Question Type Selection */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Question Format
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "coding", label: "Coding Problem" },
                { id: "conceptual", label: "Conceptual Deep Dive" },
                { id: "mcq", label: "Multiple Choice" },
              ] as const
            ).map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => setQuestionType(t.id)}
                className={`py-2 px-1 rounded-xl border text-xs text-center transition-all ${
                  questionType === t.id
                    ? "border-indigo-500 bg-indigo-950/30 text-white font-semibold"
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isGenerating}>
            Cancel
          </Button>
          <Button type="submit" variant="glow" size="sm" disabled={isGenerating || !activeJob}>
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Synthesizing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Generate Problem
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
