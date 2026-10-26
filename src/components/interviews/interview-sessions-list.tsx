"use client";

import * as React from "react";
import { InterviewSessionRecord } from "@/types/interview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BotMessageSquare,
  Calendar,
  ArrowRight,
  History,
} from "lucide-react";

interface InterviewSessionsListProps {
  sessions: InterviewSessionRecord[];
  onSelectSession: (session: InterviewSessionRecord) => void;
  activeSessionId?: string;
}

export function InterviewSessionsList({
  sessions,
  onSelectSession,
  activeSessionId,
}: InterviewSessionsListProps) {
  if (!sessions || sessions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500 space-y-2">
        <History className="h-6 w-6 mx-auto text-slate-600 mb-1" />
        <p className="font-medium text-slate-400">No previous interview simulations yet</p>
        <p className="text-[11px]">Configure and launch an interview above to test your responses.</p>
      </div>
    );
  }

  const getStatusBadge = (stage: string, score?: number) => {
    if (stage === "completed") {
      return (
        <Badge variant={score && score >= 75 ? "success" : "warning"} className="text-[10px]">
          Score: {score || 0}%
        </Badge>
      );
    }
    if (stage === "in_progress") {
      return (
        <Badge variant="indigo" className="text-[10px] animate-pulse">
          In Progress
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-[10px]">
        Concluded Early
      </Badge>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <History className="h-3.5 w-3.5 text-indigo-400" />
          Previous Interview Sessions ({sessions.length})
        </h3>
        <span className="text-[11px] text-slate-500">Click to review debrief scorecard</span>
      </div>

      <div className="space-y-2">
        {sessions.map((item) => {
          const isSelected = item.id === activeSessionId;
          return (
            <div
              key={item.id}
              onClick={() => onSelectSession(item)}
              className={`group flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? "border-indigo-500/50 bg-indigo-950/20 shadow-md shadow-indigo-500/5"
                  : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border shrink-0 ${
                    isSelected
                      ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-400"
                      : "border-slate-800 bg-slate-950 text-slate-400 group-hover:text-white"
                  }`}
                >
                  <BotMessageSquare className="h-4 w-4" />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-white truncate max-w-xs md:max-w-md">
                      {item.job_title || "Mock Technical Round"}
                    </span>
                    {getStatusBadge(item.stage, item.report?.overall_score)}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 truncate">
                    <span>{item.job_company || "Target Co"}</span>
                    <span>&bull;</span>
                    <span className="capitalize">{item.interview_type.replace("_", " ")}</span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-500" />
                      {new Date(item.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant={item.stage === "in_progress" ? "glow" : "ghost"}
                  className="h-7 text-xs px-2.5"
                >
                  <span>{item.stage === "in_progress" ? "Resume" : "Scorecard"}</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
