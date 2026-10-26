"use client";

import * as React from "react";
import { StoredAnalysisItem } from "@/types/resume-analysis";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  History,
  FileText,
  Trash2,
  ChevronRight,
  Calendar,
  AlertTriangle,
} from "lucide-react";

interface ResumeHistoryListProps {
  analyses: StoredAnalysisItem[];
  selectedId: string | null;
  onSelect: (analysis: StoredAnalysisItem) => void;
  onDelete: (id: string) => Promise<void>;
  isDeletingId?: string | null;
}

export function ResumeHistoryList({
  analyses,
  selectedId,
  onSelect,
  onDelete,
  isDeletingId,
}: ResumeHistoryListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const getBadgeVariant = (score: number): "success" | "indigo" | "warning" => {
    if (score >= 80) return "success";
    if (score >= 60) return "indigo";
    return "warning";
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    await onDelete(confirmDeleteId);
    setConfirmDeleteId(null);
  };

  if (!analyses || analyses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500 space-y-2">
        <History className="h-6 w-6 mx-auto text-slate-600 mb-1" />
        <p className="font-medium text-slate-400">No previous analyses saved yet</p>
        <p className="text-[11px]">Upload a resume above to generate your first diagnostic report.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <History className="h-3.5 w-3.5 text-indigo-400" />
          Previous Analyses ({analyses.length})
        </h3>
        <span className="text-[11px] text-slate-500">Click to inspect diagnostic report</span>
      </div>

      <div className="space-y-2">
        {analyses.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <div
              key={item.id}
              onClick={() => onSelect(item)}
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
                  <FileText className="h-4 w-4" />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-white truncate max-w-xs md:max-w-sm">
                      {item.resume_file_name || "Resume Analysis"}
                    </span>
                    <Badge variant={getBadgeVariant(item.match_score)} className="text-[10px]">
                      {item.match_score}% Match
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 truncate">
                    <span>
                      {item.job_title} &bull; {item.job_company}
                    </span>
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
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDeleteId(item.id);
                  }}
                  disabled={isDeletingId === item.id}
                  className="h-7 w-7 p-0 text-slate-500 hover:text-rose-400 hover:bg-rose-950/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
                <ChevronRight
                  className={`h-4 w-4 transition-transform ${
                    isSelected ? "text-indigo-400 translate-x-0.5" : "text-slate-600 group-hover:text-slate-400"
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Resume Analysis"
        description="Are you sure you want to remove this analysis report? This action cannot be undone."
      >
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              This will remove the analysis record and clean up associated storage files if unused.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDeleteId(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
            >
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
