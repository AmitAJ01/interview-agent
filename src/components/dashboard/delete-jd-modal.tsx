"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./workspace-context";
import { AlertTriangle } from "lucide-react";

export function DeleteJDModal() {
  const { deletingJD, setDeletingJD, deleteJob } = useWorkspace();
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!deletingJD) return null;

  const handleConfirm = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      const res = await deleteJob(deletingJD.id);
      if (!res.success) {
        setError(res.error || "Failed to delete workspace.");
        setIsDeleting(false);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred."
      );
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(deletingJD)}
      onClose={() => !isDeleting && setDeletingJD(null)}
      title="Delete Job Description Workspace"
      className="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3.5 text-xs text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-white">This action cannot be undone.</p>
            <p className="text-slate-300">
              Are you sure you want to permanently delete the workspace for{" "}
              <strong className="text-white">
                {deletingJD.title} ({deletingJD.company})
              </strong>
              ?
            </p>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-400">{error}</p>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDeletingJD(null)}
            disabled={isDeleting}
            size="sm"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            isLoading={isDeleting}
            disabled={isDeleting}
            size="sm"
          >
            {isDeleting ? "Deleting..." : "Delete Workspace"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
