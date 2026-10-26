"use client";

import * as React from "react";
import { KnowledgeSource, KnowledgeTopic } from "@/types/rag";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BookOpen,
  ExternalLink,
  ShieldCheck,
  Layers,
  Search,
  BookPlus,
} from "lucide-react";

interface KnowledgeSourcesListProps {
  sources: KnowledgeSource[];
  onOpenRegisterModal: () => void;
  isLoading?: boolean;
}

const TOPIC_LABELS: Record<KnowledgeTopic, { label: string; color: string }> = {
  dsa: { label: "Algorithms & DSA", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  os: { label: "Operating Systems", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  dbms: { label: "Databases & MVCC", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  networking: { label: "Computer Networks", color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  security: { label: "Application Security", color: "bg-rose-500/10 text-rose-400 border-rose-500/20" },
  distributed_systems: { label: "Distributed Systems", color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
  system_design: { label: "System Design & SRE", color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" },
};

export function KnowledgeSourcesList({
  sources,
  onOpenRegisterModal,
  isLoading = false,
}: KnowledgeSourcesListProps) {
  const [selectedTopic, setSelectedTopic] = React.useState<string>("all");
  const [selectedScope, setSelectedScope] = React.useState<"all" | "curated" | "custom">("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const filteredSources = React.useMemo(() => {
    return sources.filter((s) => {
      if (selectedTopic !== "all" && s.topic !== selectedTopic) return false;
      if (selectedScope === "curated" && !s.is_public) return false;
      if (selectedScope === "custom" && s.is_public) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = s.title.toLowerCase().includes(q);
        const matchesPub = s.publisher.toLowerCase().includes(q);
        const matchesTopic = s.topic.toLowerCase().includes(q);
        if (!matchesTitle && !matchesPub && !matchesTopic) return false;
      }
      return true;
    });
  }, [sources, selectedTopic, selectedScope, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Controls & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Filter by title, publisher, or concept..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-slate-950/80 border-slate-800 text-xs text-slate-200 placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => setSelectedScope("all")}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                selectedScope === "all"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              All ({sources.length})
            </button>
            <button
              onClick={() => setSelectedScope("curated")}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                selectedScope === "curated"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Curated Public ({sources.filter((s) => s.is_public).length})
            </button>
            <button
              onClick={() => setSelectedScope("custom")}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                selectedScope === "custom"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Custom Docs ({sources.filter((s) => !s.is_public).length})
            </button>
          </div>
        </div>

        <Button
          onClick={onOpenRegisterModal}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium gap-2 shrink-0"
        >
          <BookPlus className="h-4 w-4" />
          Register Custom Document
        </Button>
      </div>

      {/* Topic filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedTopic("all")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
            selectedTopic === "all"
              ? "bg-slate-800 border-indigo-500/60 text-white font-medium"
              : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700"
          }`}
        >
          All Topics
        </button>
        {Object.entries(TOPIC_LABELS).map(([topicKey, meta]) => {
          const count = sources.filter((s) => s.topic === topicKey).length;
          const isSelected = selectedTopic === topicKey;
          return (
            <button
              key={topicKey}
              onClick={() => setSelectedTopic(topicKey)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all flex items-center gap-1.5 ${
                isSelected
                  ? `${meta.color} font-medium border-current`
                  : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700"
              }`}
            >
              <span>{meta.label}</span>
              <span className="text-[10px] opacity-75 font-mono">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Sources Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-48 rounded-xl bg-slate-900/40 border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filteredSources.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-slate-900/30 border border-slate-800/80">
          <BookOpen className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No sources found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            No technical documents match your current filter criteria. Try adjusting the filter or register a new document.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSources.map((source) => {
            const topicInfo = TOPIC_LABELS[source.topic] || {
              label: source.topic,
              color: "bg-slate-800 text-slate-300 border-slate-700",
            };

            return (
              <Card
                key={source.id}
                className="flex flex-col justify-between p-5 bg-slate-900/70 hover:bg-slate-900/90 border-slate-800 hover:border-slate-700 transition-all group"
              >
                <div className="space-y-3">
                  {/* Top badges: Topic + Visibility */}
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className={`text-[11px] px-2 py-0.5 border ${topicInfo.color}`}>
                      {topicInfo.label}
                    </Badge>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        source.is_public
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                      }`}
                    >
                      {source.is_public ? "Curated Public" : "User Document"}
                    </span>
                  </div>

                  {/* Title & Publisher */}
                  <div>
                    <h3 className="font-semibold text-white text-sm line-clamp-2 group-hover:text-indigo-300 transition-colors">
                      {source.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-medium">
                      <span>{source.publisher}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-[11px] text-slate-500 capitalize">
                        {source.document_type.replace("_", " ")}
                      </span>
                    </p>
                  </div>

                  {/* Stats and License info */}
                  <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1 bg-slate-950/60 px-2 py-1 rounded border border-slate-800">
                      <Layers className="h-3 w-3 text-indigo-400" />
                      <span>{source.chunks_count ?? "Vectorized"} chunks</span>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950/60 px-2 py-1 rounded border border-slate-800">
                      <ShieldCheck className="h-3 w-3 text-emerald-400" />
                      <span className="truncate max-w-[120px]" title={source.license_notes}>
                        {source.license_notes || "Verified Source"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer action link */}
                <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                    <span>HNSW Vector Index</span>
                  </div>

                  {source.canonical_url ? (
                    <a
                      href={source.canonical_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                    >
                      <span>Canonical Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-slate-500">Internal Document</span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
