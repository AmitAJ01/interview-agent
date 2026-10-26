"use client";

import * as React from "react";
import { PracticeAnalytics } from "@/types/practice";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  Target,
  CheckCircle2,
  AlertTriangle,
  Code2,
  Database,
  Cpu,
  Layers,
  Sparkles,
} from "lucide-react";

interface PracticeAnalyticsStripProps {
  analytics: PracticeAnalytics | null;
  targetRoleTitle?: string;
}

export function PracticeAnalyticsStrip({
  analytics,
  targetRoleTitle,
}: PracticeAnalyticsStripProps) {
  if (!analytics) return null;

  const { total_attempts, passed_count, average_score, category_breakdown, recommended_weak_areas } =
    analytics;

  const passRate = total_attempts > 0 ? Math.round((passed_count / total_attempts) * 100) : 0;

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "dsa":
        return <Code2 className="h-3.5 w-3.5 text-indigo-400" />;
      case "sql":
        return <Database className="h-3.5 w-3.5 text-sky-400" />;
      case "core_cs":
        return <Cpu className="h-3.5 w-3.5 text-amber-400" />;
      case "role_specific":
        return <Layers className="h-3.5 w-3.5 text-emerald-400" />;
      default:
        return <Code2 className="h-3.5 w-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 1. Overall Completion & Accuracy Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-indigo-400" />
            Practice Readiness
          </span>
          <Badge variant={passRate >= 70 ? "success" : "warning"} className="text-[10px]">
            {passRate}% Pass Rate
          </Badge>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-white">{passed_count}</span>
          <span className="text-xs text-slate-400">/ {total_attempts} attempts passed</span>
          <span className="text-slate-600">&bull;</span>
          <span className="text-xs text-slate-300">Avg {average_score} pts</span>
        </div>

        <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(5, passRate))}%` }}
          />
        </div>
      </div>

      {/* 2. Topic Category Breakdown */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-indigo-400" />
            Skill Competency Breakdown
          </span>
          <span className="text-[11px] text-slate-500">Live Scored</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {Object.entries(category_breakdown).map(([cat, perf]) => (
            <div
              key={cat}
              className="flex items-center justify-between p-2 rounded-lg bg-slate-950/40 border border-slate-800/80"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {getCategoryIcon(cat)}
                <span className="text-[11px] text-slate-300 uppercase truncate">
                  {cat.replace("_", " ")}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-200 shrink-0">
                {perf.passed}/{perf.attempted}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Personalized Weak Area & Focus Recommendation */}
      <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950/20 to-slate-900/60 p-5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Recommended Drill
          </span>
          <span className="text-[10px] text-indigo-400 font-medium">
            {targetRoleTitle ? "For " + targetRoleTitle : "Job Focus"}
          </span>
        </div>

        {recommended_weak_areas && recommended_weak_areas.length > 0 ? (
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              {recommended_weak_areas[0].topic}
            </h4>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {recommended_weak_areas[0].reason}
            </p>
          </div>
        ) : (
          <div className="text-xs text-slate-400 flex items-center gap-1.5 pt-1">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>High performance across all categories. Continue with Hard mock questions.</span>
          </div>
        )}
      </div>
    </div>
  );
}
