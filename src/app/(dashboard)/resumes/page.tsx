"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  UploadCloud,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";

export default function ResumesPage() {
  const { activeJob } = useWorkspace();

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Resume Intelligence & Gap Analysis
        </h1>
        <p className="text-xs text-slate-400">
          Cross-examine your resume against <span className="text-indigo-400 font-semibold">{activeJob?.title || "your target role"}</span> to identify missing keywords and generate truthful improvements.
        </p>
      </div>

      {/* Upload Dropzone Preview */}
      <div className="rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900/40 p-8 text-center hover:border-indigo-500/50 transition-colors">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-3">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-white">
          Upload your resume (PDF or DOCX)
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Stored in your private Supabase Storage bucket with zero-trust RLS policies.
        </p>
        <div className="mt-4 flex justify-center">
          <Button size="sm" variant="secondary" className="text-xs">
            Select Resume File
          </Button>
        </div>
      </div>

      {/* Analysis Preview Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-800/80 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">Analysis: Software_Engineer_Resume.pdf</CardTitle>
              <Badge variant="success" className="text-[10px]">
                84% JD Match
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Evaluated against active target: <span className="text-white font-medium">{activeJob?.company} - {activeJob?.title}</span>
            </CardDescription>
          </div>

          <Button size="sm" variant="glow" className="text-xs">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            Re-run Diagnostic
          </Button>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          {/* Skills Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-4 space-y-2">
              <h4 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Matching Requirements (Found in Resume)
              </h4>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["TypeScript", "React", "PostgreSQL", "REST APIs", "CI/CD Pipelines", "Docker"].map((item, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-emerald-500/10 text-emerald-300 px-2 py-0.5 text-[11px] font-medium border border-emerald-500/20"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-4 space-y-2">
              <h4 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Missing or Weakly Evidenced Requirements
              </h4>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["Distributed Systems", "Kafka / Event Streaming", "PCI-DSS Compliance", "Idempotency Patterns"].map((item, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-amber-500/10 text-amber-300 px-2 py-0.5 text-[11px] font-medium border border-amber-500/20"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Truthful Bullet Improvements */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              Truthful Resume Bullet Improvements
            </h4>
            <div className="space-y-2 text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-1">
                <span className="text-[10px] uppercase font-bold text-rose-400">Current bullet:</span>
                <p className="text-slate-400">&ldquo;Helped with payment processing and backend API endpoints.&rdquo;</p>
                <div className="pt-1">
                  <span className="text-[10px] uppercase font-bold text-emerald-400">Recommended truthful enhancement:</span>
                  <p className="text-slate-200 font-medium">
                    &ldquo;Engineered resilient Node.js payment endpoints handling idempotent charge requests with transactional PostgreSQL logging.&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Generated Questions based on resume */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
              Probable Interview Questions Based On Your Experience
            </h4>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-slate-200">
                1. &ldquo;You mentioned scaling a PostgreSQL database from 10k to 500k daily records. What indexing strategies or partitioning did you apply?&rdquo;
              </div>
              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-slate-200">
                2. &ldquo;How did you ensure idempotency when handling webhook retries in your previous payment service?&rdquo;
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
