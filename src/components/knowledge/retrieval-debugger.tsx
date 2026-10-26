"use client";

import * as React from "react";
import { RetrievalResult, RetrievedPassage, KnowledgeTopic } from "@/types/rag";
import { searchKnowledgeAction } from "@/lib/rag/knowledge-actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  SlidersHorizontal,
  ExternalLink,
  Layers,
  Clock,
  Sparkles,
  CheckCircle2,
  Copy,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";

const SAMPLE_QUERIES = [
  "Explain PostgreSQL MVCC snapshot isolation and transaction visibility",
  "How does TCP three-way handshake and connection teardown work?",
  "What are OWASP recommendations for mitigating SQL injection vulnerabilities?",
  "How does Kafka partition rebalancing and consumer group lag work?",
  "Explain cache invalidation strategies and the dual-write problem in distributed systems",
  "What is the difference between Dijkstra and Bellman-Ford shortest path algorithms?",
];

export function RetrievalDebugger() {
  const [query, setQuery] = React.useState(SAMPLE_QUERIES[0]);
  const [topic, setTopic] = React.useState<KnowledgeTopic | "all">("all");
  const [topK, setTopK] = React.useState<number>(5);
  const [threshold, setThreshold] = React.useState<number>(0.45);

  const [isLoading, setIsLoading] = React.useState(false);
  const [results, setResults] = React.useState<RetrievalResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [expandedPassages, setExpandedPassages] = React.useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleSearch = async (queryText?: string) => {
    const textToSearch = queryText || query;
    if (!textToSearch.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await searchKnowledgeAction({
        query: textToSearch.trim(),
        top_k: topK,
        threshold: threshold,
        topic: topic === "all" ? undefined : topic,
      });

      if (!res.success) {
        setError(res.error || "Retrieval failed.");
      } else if (res.data) {
        setResults(res.data);
        // Expand first two by default
        const initExpanded: Record<string, boolean> = {};
        res.data.passages.slice(0, 2).forEach((p) => {
          const cId = p.chunk_id || p.chunkId;
          initExpanded[cId] = true;
        });
        setExpandedPassages(initExpanded);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred during retrieval.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpand = (chunkId: string) => {
    setExpandedPassages((prev) => ({
      ...prev,
      [chunkId]: !prev[chunkId],
    }));
  };

  const handleCopy = (chunkId: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(chunkId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Search & Parameters Control Panel */}
      <Card className="p-5 bg-slate-900/80 border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-indigo-400">
            <SlidersHorizontal className="h-5 w-5" />
            <h3 className="font-semibold text-white text-sm">Semantic Retrieval Inspector</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Model: text-embedding-004 (768 dims) • HNSW pgvector
          </span>
        </div>

        {/* Input bar */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Enter search query or candidate interview topic..."
              className="pl-10 bg-slate-950/90 border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
            />
          </div>

          <Button
            onClick={() => handleSearch()}
            disabled={isLoading || !query.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 shrink-0"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                Retrieving...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Run Retrieval
              </span>
            )}
          </Button>
        </div>

        {/* Quick query presets */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Test Queries (Click to Run):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_QUERIES.map((sq, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setQuery(sq);
                  handleSearch(sq);
                }}
                className="text-[11px] text-slate-400 bg-slate-950/60 hover:bg-slate-800 border border-slate-800/80 px-2.5 py-1 rounded-md transition-colors text-left truncate max-w-xs"
              >
                {sq}
              </button>
            ))}
          </div>
        </div>

        {/* Hyperparameters tuning */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-800/60 text-xs">
          {/* Topic Scope */}
          <div className="space-y-1.5">
            <label htmlFor="inspector-topic" className="text-slate-400 font-medium block">
              Topic Scope
            </label>
            <select
              id="inspector-topic"
              aria-label="Topic Scope"
              value={topic}
              onChange={(e) => setTopic(e.target.value as KnowledgeTopic | "all")}
              className="w-full bg-slate-950/80 border border-slate-800 h-8 rounded-lg px-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Topics (Global Search)</option>
              <option value="dsa">Algorithms & Data Structures</option>
              <option value="os">Operating Systems & Concurrency</option>
              <option value="dbms">Database Systems & MVCC</option>
              <option value="networking">Computer Networks & HTTP</option>
              <option value="security">Application Security (AppSec)</option>
              <option value="distributed_systems">Distributed Systems & Messaging</option>
              <option value="system_design">System Design & Reliability</option>
            </select>
          </div>

          {/* Top-K Selector */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-slate-400 font-medium">
              <span>Top-K Passages</span>
              <span className="text-indigo-400 font-mono font-semibold">{topK}</span>
            </div>
            <div className="flex gap-2">
              {[3, 5, 8].map((k) => (
                <button
                  key={k}
                  onClick={() => setTopK(k)}
                  className={`flex-1 py-1 rounded text-xs border font-medium transition-colors ${
                    topK === k
                      ? "bg-indigo-600/30 border-indigo-500 text-indigo-300"
                      : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  k = {k}
                </button>
              ))}
            </div>
          </div>

          {/* Min Similarity Threshold */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-slate-400 font-medium">
              <span>Cosine Threshold</span>
              <span className="text-indigo-400 font-mono font-semibold">{threshold.toFixed(2)}</span>
            </div>
            <div className="pt-2">
              <input
                type="range"
                min="0.20"
                max="0.80"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-800/60 text-rose-300 text-sm flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Section */}
      {results && (
        <div className="space-y-4">
          {/* Metrics summary bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
            <div className="flex items-center gap-4 text-slate-400">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-400" />
                <span>
                  Latency:{" "}
                  <strong className="text-white font-mono">
                    {results.metrics?.latency_ms ?? results.executionTimeMs} ms
                  </strong>
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-emerald-400" />
                <span>
                  Evaluated:{" "}
                  <strong className="text-white font-mono">
                    {results.metrics?.total_candidates_evaluated ?? 21} chunks
                  </strong>
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-purple-400" />
                <span>
                  Retrieved:{" "}
                  <strong className="text-white font-mono">
                    {results.passages.length} passages
                  </strong>
                </span>
              </span>
            </div>

            <Badge
              variant="outline"
              className="border-indigo-500/30 bg-indigo-500/10 text-indigo-300 font-mono text-[11px]"
            >
              Min Similarity: {results.metrics?.threshold_applied ?? threshold}
            </Badge>
          </div>

          {/* Passages List */}
          {results.passages.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-slate-900/40 border border-slate-800">
              <AlertCircle className="h-8 w-8 text-amber-500/80 mx-auto mb-2" />
              <h4 className="text-sm font-semibold text-slate-200">No passages matched threshold</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No indexed chunks exceeded the similarity threshold of {threshold}. Try lowering the
                threshold or expanding topic scope.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.passages.map((passage: RetrievedPassage) => {
                const cId = passage.chunk_id || passage.chunkId;
                const sTitle = passage.source_title || passage.sourceTitle;
                const sScore = passage.similarity_score !== undefined ? passage.similarity_score : passage.similarity;
                const hHeading = passage.heading_path || passage.section_heading || passage.sectionHeading;
                const cUrl = passage.canonical_url || passage.canonicalUrl;

                const isExpanded = !!expandedPassages[cId];
                const scorePercent = (sScore * 100).toFixed(1);
                const scoreColor =
                  sScore >= 0.7
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : sScore >= 0.5
                    ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                    : "bg-slate-800 text-slate-400 border-slate-700";

                return (
                  <Card
                    key={cId}
                    className="p-4 bg-slate-900/70 border-slate-800 hover:border-slate-700 transition-all"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">
                            #{passage.rank || 1}
                          </span>
                          <h4 className="font-semibold text-sm text-white">
                            {sTitle}
                          </h4>
                          <Badge variant="outline" className={`font-mono text-xs ${scoreColor}`}>
                            {scorePercent}% match ({sScore.toFixed(3)})
                          </Badge>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="font-medium text-slate-300">{passage.publisher}</span>
                          {hHeading && (
                            <>
                              <span className="text-slate-600">›</span>
                              <span className="text-indigo-400/90 font-mono text-[11px] truncate max-w-md">
                                {hHeading}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {cUrl && (
                          <a
                            href={cUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-slate-800 rounded transition-colors"
                            title="Open Canonical Source"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          onClick={() => handleCopy(cId, passage.content)}
                          className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
                          title="Copy Chunk Content"
                        >
                          {copiedId === cId ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => toggleExpand(cId)}
                          className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Content Preview / Full */}
                    <div className="mt-3 pt-3 border-t border-slate-800/60 text-xs">
                      <div
                        className={`text-slate-300 font-mono whitespace-pre-wrap leading-relaxed ${
                          !isExpanded ? "line-clamp-3" : ""
                        }`}
                      >
                        {passage.content}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Chunk ID: {cId.slice(0, 12)}...</span>
                        <button
                          onClick={() => toggleExpand(cId)}
                          className="text-indigo-400 hover:text-indigo-300 font-medium"
                        >
                          {isExpanded ? "Show Less" : "Show Full Chunk"}
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
