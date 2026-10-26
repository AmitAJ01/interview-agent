"use client";

import * as React from "react";
import { PracticeFilter, QuestionCategory, QuestionDifficulty, QuestionType } from "@/types/practice";
import { Button } from "@/components/ui/button";
import {
  Search,
  Sparkles,
  Filter,
  CheckCircle2,
  Code2,
  Database,
  Cpu,
  Layers,
} from "lucide-react";

interface PracticeFilterBarProps {
  filter: PracticeFilter;
  onChange: (updated: PracticeFilter) => void;
  onOpenGenerateModal: () => void;
  targetRoleTitle?: string;
}

export function PracticeFilterBar({
  filter,
  onChange,
  onOpenGenerateModal,
}: PracticeFilterBarProps) {
  const categories: Array<{ id: QuestionCategory | "all"; label: string; icon: React.ReactNode }> = [
    { id: "all", label: "All Topics", icon: <Filter className="h-3.5 w-3.5" /> },
    { id: "dsa", label: "DSA", icon: <Code2 className="h-3.5 w-3.5 text-indigo-400" /> },
    { id: "core_cs", label: "Core CS", icon: <Cpu className="h-3.5 w-3.5 text-amber-400" /> },
    { id: "sql", label: "SQL & DB", icon: <Database className="h-3.5 w-3.5 text-sky-400" /> },
    { id: "role_specific", label: "Role-Specific", icon: <Layers className="h-3.5 w-3.5 text-emerald-400" /> },
  ];

  return (
    <div className="space-y-4">
      {/* Category Pills & Generate CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900/60 border border-slate-800 rounded-xl">
          {categories.map((c) => {
            const isActive = (filter.category || "all") === c.id;
            return (
              <button
                key={c.id}
                onClick={() => onChange({ ...filter, category: c.id })}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}
              >
                {c.icon}
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        <Button
          size="sm"
          variant="glow"
          onClick={onOpenGenerateModal}
          className="self-start sm:self-auto text-xs shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5 mr-1.5" />
          Generate JD Problem
        </Button>
      </div>

      {/* Secondary Controls: Search, Difficulty, Type, Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search problem title, concepts, or tags..."
              value={filter.search || ""}
              onChange={(e) => onChange({ ...filter, search: e.target.value })}
              className="w-full rounded-xl border border-slate-800 bg-slate-900/60 pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Difficulty Filter */}
          <select
            aria-label="Filter by Difficulty"
            value={filter.difficulty || "all"}
            onChange={(e) =>
              onChange({ ...filter, difficulty: e.target.value as QuestionDifficulty | "all" })
            }
            className="rounded-xl border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-xs text-slate-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Any Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          {/* Question Type Filter */}
          <select
            aria-label="Filter by Question Type"
            value={filter.question_type || "all"}
            onChange={(e) =>
              onChange({ ...filter, question_type: e.target.value as QuestionType | "all" })
            }
            className="rounded-xl border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-xs text-slate-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Formats</option>
            <option value="coding">Coding (with Editor)</option>
            <option value="conceptual">Conceptual Answer</option>
            <option value="mcq">Multiple Choice</option>
          </select>
        </div>

        {/* Status Toggle (All / Unsolved / Solved) */}
        <div className="flex items-center gap-1 bg-slate-900/40 p-1 border border-slate-800 rounded-xl">
          <button
            onClick={() => onChange({ ...filter, status: "all" })}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
              (filter.status || "all") === "all"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            All
          </button>
          <button
            onClick={() => onChange({ ...filter, status: "completed" })}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors ${
              filter.status === "completed"
                ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" />
            Solved
          </button>
          <button
            onClick={() => onChange({ ...filter, status: "unattempted" })}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
              filter.status === "unattempted"
                ? "bg-indigo-950/60 text-indigo-300 border border-indigo-500/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Unsolved
          </button>
        </div>
      </div>
    </div>
  );
}
