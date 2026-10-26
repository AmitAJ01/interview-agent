"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play } from "lucide-react";

export default function InterviewsPage() {
  const { activeJob } = useWorkspace();

  const sessions = [
    {
      id: "int-1",
      title: "Senior Full-Stack Technical Round",
      company: "Stripe",
      score: 84,
      duration: "24m 10s",
      date: "Oct 24, 2026",
      status: "completed",
      summary: "Strong system design clarity and SQL indexing strategies; minor hesitations on distributed locking edge cases.",
    },
    {
      id: "int-2",
      title: "Behavioral & Leadership Principles",
      company: "Datadog",
      score: 78,
      duration: "18m 45s",
      date: "Oct 20, 2026",
      status: "completed",
      summary: "Well-structured STAR answers regarding cross-team conflicts; could emphasize quantitative business impact more.",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            AI Mock Interview Agent
          </h1>
          <p className="text-xs text-slate-400">
            Interactive multi-turn interview simulations tailored to <span className="text-indigo-400 font-semibold">{activeJob?.title || "your target role"}</span>.
          </p>
        </div>

        <Button size="sm" variant="glow" className="flex items-center gap-2 self-start sm:self-auto text-xs">
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Start New Interview Session</span>
        </Button>
      </div>

      {/* Active Session Configuration Card */}
      <Card className="border-indigo-500/30 bg-gradient-to-br from-indigo-950/20 via-slate-900 to-slate-900/80">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Ready to Interview: {activeJob?.title || "Software Engineer"}</CardTitle>
              <CardDescription>
                The AI Agent will conduct a 25-minute structured interview combining technical architecture, algorithmic reasoning, and role-specific vetting.
              </CardDescription>
            </div>
            <Badge variant="indigo" className="text-[10px]">
              Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Duration</span>
              <span className="font-semibold text-white">25 Minutes</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Interviewer Persona</span>
              <span className="font-semibold text-white">Staff Systems Architect</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Deliverable</span>
              <span className="font-semibold text-white">Transcript + Structured Scorecard</span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button size="sm" variant="default" className="text-xs">
              Begin Session Now
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Completed Interview Scorecards */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white tracking-tight">
          Completed Interview Scorecards
        </h2>

        <div className="space-y-3">
          {sessions.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">{s.title}</h3>
                    <Badge variant="success" className="text-[10px]">
                      Score: {s.score}/100
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400">
                    <span className="text-slate-300 font-medium">{s.company}</span> • {s.date} • {s.duration}
                  </p>
                  <p className="text-xs text-slate-300 pt-1 leading-relaxed max-w-3xl">
                    {s.summary}
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <Button size="sm" variant="outline" className="text-xs">
                    View Scorecard Report
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
