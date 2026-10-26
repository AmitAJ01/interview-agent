"use client";

import * as React from "react";
import { KnowledgeSource } from "@/types/rag";
import { getKnowledgeSourcesAction } from "@/lib/rag/knowledge-actions";
import { KnowledgeSourcesList } from "@/components/knowledge/knowledge-sources-list";
import { GroundedQaPanel } from "@/components/knowledge/grounded-qa-panel";
import { RetrievalDebugger } from "@/components/knowledge/retrieval-debugger";
import { RegisterSourceModal } from "@/components/knowledge/register-source-modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  Sparkles,
  SlidersHorizontal,
  BookPlus,
  ShieldCheck,
  Cpu,
  Layers,
  RefreshCw,
} from "lucide-react";

export default function KnowledgePage() {
  const [activeTab, setActiveTab] = React.useState<"sources" | "qa" | "debugger">("sources");
  const [sources, setSources] = React.useState<KnowledgeSource[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = React.useState(false);

  const fetchSources = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getKnowledgeSourcesAction();
      if (res.success && res.data) {
        setSources(res.data);
      }
    } catch (err) {
      console.error("Failed to load knowledge sources:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let isMounted = true;
    getKnowledgeSourcesAction()
      .then((res) => {
        if (isMounted && res.success && res.data) {
          setSources(res.data);
        }
      })
      .catch((err) => {
        console.error("Failed to load knowledge sources:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const totalChunks = React.useMemo(() => {
    return sources.reduce((sum, s) => sum + (s.chunks_count || 3), 0);
  }, [sources]);

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 mb-1">
            <BookOpen className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              InterviewOS Knowledge Intelligence
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Curated Technical Knowledge Base & RAG
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Source-grounded retrieval engine powered by MIT 6.006, OSTEP, PostgreSQL 16 Docs, RFC/MDN, OWASP ASVS, Apache Kafka, and Google SRE manuals. Strictly prevents hallucinated claims.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSources}
            disabled={isLoading}
            className="border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-300 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Sources
          </Button>

          <Button
            size="sm"
            onClick={() => setIsRegisterModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
          >
            <BookPlus className="h-3.5 w-3.5 mr-1.5" />
            Add Custom Source
          </Button>
        </div>
      </div>

      {/* RAG Engine Highlights Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Vetted Sources</div>
            <div className="text-xl font-bold text-white mt-0.5">{sources.length} Cataloged</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Vector Chunks</div>
            <div className="text-xl font-bold text-white mt-0.5">{totalChunks} Chunks</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Vector Index</div>
            <div className="text-xl font-bold text-white mt-0.5">768d HNSW</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Security & Isolation</div>
            <div className="text-xl font-bold text-white mt-0.5">RLS Multi-Tenant</div>
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab("sources")}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
            activeTab === "sources"
              ? "border-indigo-500 text-white bg-indigo-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Curated Sources Catalog</span>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-slate-700 bg-slate-800/80">
            {sources.length}
          </Badge>
        </button>

        <button
          onClick={() => setActiveTab("qa")}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
            activeTab === "qa"
              ? "border-indigo-500 text-white bg-indigo-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Source-Grounded Q&A</span>
        </button>

        <button
          onClick={() => setActiveTab("debugger")}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
            activeTab === "debugger"
              ? "border-indigo-500 text-white bg-indigo-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Retrieval Debugger & Inspector</span>
        </button>
      </div>

      {/* Active Tab Content */}
      <div className="pt-2">
        {activeTab === "sources" && (
          <KnowledgeSourcesList
            sources={sources}
            onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
            isLoading={isLoading}
          />
        )}

        {activeTab === "qa" && <GroundedQaPanel />}

        {activeTab === "debugger" && <RetrievalDebugger />}
      </div>

      {/* Modal for registering custom documents */}
      <RegisterSourceModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSourceRegistered={fetchSources}
      />
    </div>
  );
}
