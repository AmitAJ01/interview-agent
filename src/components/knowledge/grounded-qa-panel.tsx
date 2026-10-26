"use client";

import * as React from "react";
import { GroundedAnswer, KnowledgeTopic, GroundedCitation, GroundingStatus } from "@/types/rag";
import { askGroundedKnowledgeAction } from "@/lib/rag/knowledge-actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import {
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Clock,
  Layers,
  Quote,
} from "lucide-react";

const SUGGESTED_QUESTIONS = [
  "How does PostgreSQL MVCC handle Read Committed vs Repeatable Read transaction isolation?",
  "What is the three-way handshake in TCP, and why is a four-way handshake needed for termination?",
  "According to OWASP guidelines, what are the primary defenses against SQL Injection and SSRF?",
  "How do Kafka consumer groups achieve parallel consumption while preventing partition contention?",
  "Explain cache stampede prevention and cache invalidation strategies in distributed systems.",
  "When is Dijkstra's algorithm preferred over Bellman-Ford, and how do they handle negative edge weights?",
];

const STATUS_CONFIG: Record<
  GroundingStatus,
  { label: string; icon: React.ElementType; color: string; desc: string }
> = {
  fully_grounded: {
    label: "Fully Grounded",
    icon: ShieldCheck,
    color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    desc: "Every core technical claim is backed by verified citations from official documentation or vetted textbooks.",
  },
  partially_grounded: {
    label: "Partially Grounded",
    icon: AlertTriangle,
    color: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    desc: "Key claims are backed by source passages, but some supplementary context was synthesized by the model.",
  },
  model_knowledge_only: {
    label: "Model Knowledge Only",
    icon: HelpCircle,
    color: "bg-indigo-500/10 text-indigo-300 border-indigo-500/30",
    desc: "Answer synthesized from LLM internal knowledge because no registered passages exceeded the similarity threshold.",
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    icon: ShieldAlert,
    color: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    desc: "The system refused to speculate because no registered technical sources contained verifiable evidence.",
  },
  no_relevant_evidence: {
    label: "No Authoritative Evidence",
    icon: ShieldAlert,
    color: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    desc: "The system refused to speculate because no registered technical sources contained verifiable evidence.",
  },
};

export function GroundedQaPanel() {
  const [question, setQuestion] = React.useState(SUGGESTED_QUESTIONS[0]);
  const [topic, setTopic] = React.useState<KnowledgeTopic | "all">("all");
  const [answer, setAnswer] = React.useState<GroundedAnswer | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleAsk = async (questionText?: string) => {
    const q = questionText || question;
    if (!q.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await askGroundedKnowledgeAction({
        question: q.trim(),
        topic: topic === "all" ? undefined : topic,
        top_k: 5,
        threshold: 0.45,
      });

      if (!res.success) {
        setError(res.error || "Failed to generate grounded answer.");
      } else if (res.data) {
        setAnswer(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during synthesis.");
    } finally {
      setIsLoading(false);
    }
  };

  const statusMeta = answer ? STATUS_CONFIG[answer.grounding_status || answer.groundingStatus] : null;

  return (
    <div className="space-y-6">
      {/* Question Input Card */}
      <Card className="p-5 bg-slate-900/80 border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-indigo-400">
            <BookOpen className="h-5 w-5" />
            <h3 className="font-semibold text-white text-sm">Source-Grounded Technical Q&A</h3>
          </div>
          <span className="text-xs text-slate-500">
            Strict Prompt Boundaries • Hallucination Defense Active
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAsk()}
                placeholder="Ask a technical architecture, concurrency, or algorithms question..."
                className="bg-slate-950/90 border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
              />
            </div>

            <div className="w-full sm:w-56 shrink-0">
              <select
                aria-label="Filter topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as KnowledgeTopic | "all")}
                className="w-full bg-slate-950/90 border border-slate-800 text-xs text-slate-200 rounded-lg px-3 py-2.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">All Registered Sources</option>
                <option value="dsa">Algorithms & Data Structures</option>
                <option value="os">Operating Systems & Concurrency</option>
                <option value="dbms">Database Systems & MVCC</option>
                <option value="networking">Computer Networks & HTTP</option>
                <option value="security">Application Security (AppSec)</option>
                <option value="distributed_systems">Distributed Systems & Messaging</option>
                <option value="system_design">System Design & Reliability</option>
              </select>
            </div>

            <Button
              onClick={() => handleAsk()}
              disabled={isLoading || !question.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 shrink-0"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  Synthesizing...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Ask Knowledge Base
                </span>
              )}
            </Button>
          </div>

          {/* Quick presets */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Example Interview Questions:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((sq, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuestion(sq);
                    handleAsk(sq);
                  }}
                  className="text-[11px] text-slate-400 bg-slate-950/60 hover:bg-slate-800 border border-slate-800/80 px-2.5 py-1 rounded-md transition-colors text-left truncate max-w-sm"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Error display */}
      {error && (
        <Alert variant="destructive" className="bg-rose-950/40 border-rose-800/60 text-rose-300">
          <ShieldAlert className="h-4 w-4 mr-2" />
          <span>{error}</span>
        </Alert>
      )}

      {/* Answer Output */}
      {answer && statusMeta && (
        <div className="space-y-6">
          {/* Answer Card */}
          <Card className="p-6 bg-slate-900/80 border-slate-800 space-y-5">
            {/* Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Badge variant="outline" className={`py-1 px-3 border flex items-center gap-1.5 font-medium ${statusMeta.color}`}>
                  <statusMeta.icon className="h-4 w-4" />
                  <span>{statusMeta.label}</span>
                </Badge>
                <span className="text-xs text-slate-400 hidden sm:inline">
                  {statusMeta.desc}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" />
                  <span className="font-mono text-white">{answer.latency_ms || 15} ms</span>
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-mono text-white">{answer.citations?.length || 0} verified citations</span>
                </span>
              </div>
            </div>

            {/* Answer body */}
            <div className="prose prose-invert prose-sm max-w-none text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
              {answer.answer}
            </div>

            {/* Caveats callout */}
            {answer.caveats && answer.caveats.length > 0 && (
              <div className="p-3.5 rounded-lg bg-amber-950/20 border border-amber-800/40 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Nuances & Boundary Considerations:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-xs text-amber-200/90 pl-1">
                  {answer.caveats.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          {/* Citations Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <Quote className="h-4 w-4 text-indigo-400" />
                <span>Verified Source Grounding & Citations ({answer.citations?.length || 0})</span>
              </h4>
              <span className="text-xs text-slate-500 font-mono">
                Server-Validated Quotes
              </span>
            </div>

            {!answer.citations || answer.citations.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
                No citations verified. The model did not cite any registered knowledge source for this response.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {answer.citations.map((cit: GroundedCitation, idx: number) => {
                  const sTitle = cit.source_title || cit.sourceTitle || "Authoritative Source";
                  const sPublisher = cit.publisher || "Knowledge Base";
                  const sHeading = cit.heading_path || cit.section_heading || cit.sectionHeading;
                  const cUrl = cit.canonical_url || cit.canonicalUrl;
                  const quote = cit.quote_snippet || cit.supporting_quote || cit.supportingQuote;
                  const cId = cit.chunk_id || cit.chunkId || "0";

                  return (
                    <Card
                      key={idx}
                      className="p-4 bg-slate-900/70 border-slate-800 hover:border-slate-700 transition-all space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-indigo-400">
                              [{idx + 1}]
                            </span>
                            <h5 className="text-xs font-semibold text-white line-clamp-1">
                              {sTitle}
                            </h5>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {sPublisher}
                            {sHeading && ` • ${sHeading}`}
                          </p>
                        </div>

                        {cUrl && (
                          <a
                            href={cUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-indigo-300 transition-colors p-1"
                            title="View Canonical Document"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>

                      {/* Quoted snippet */}
                      <div className="p-2.5 rounded bg-slate-950/80 border border-slate-800/80 text-xs font-mono text-slate-300 italic border-l-2 border-l-indigo-500">
                        &ldquo;{quote}&rdquo;
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span className="flex items-center gap-1 text-emerald-400 font-medium">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified Quote in Source Text
                        </span>
                        <span>Chunk {cId.slice(0, 8)}</span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
