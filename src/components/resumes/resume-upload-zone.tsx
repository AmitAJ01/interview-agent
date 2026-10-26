"use client";

import * as React from "react";
import { JobDescription } from "@/types/database";
import { validateResumeMetadata } from "@/lib/resume-validation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import {
  UploadCloud,
  FileText,
  X,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

interface ResumeUploadZoneProps {
  activeJob: JobDescription | null;
  onAnalyze: (file: File) => Promise<void>;
  isAnalyzing: boolean;
  analyzingStep: string;
}

export function ResumeUploadZone({
  activeJob,
  onAnalyze,
  isAnalyzing,
  analyzingStep,
}: ResumeUploadZoneProps) {
  const [dragOver, setDragOver] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File) => {
    setValidationError(null);
    const validation = validateResumeMetadata(file.name, file.size, file.type);
    if (!validation.isValid) {
      setValidationError(validation.error || "Invalid file.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (isAnalyzing) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isAnalyzing) {
      setDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setValidationError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || isAnalyzing || !activeJob) return;
    await onAnalyze(selectedFile);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-4">
      {validationError && (
        <Alert variant="destructive">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        </Alert>
      )}

      {/* Dropzone container */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-8 transition-all ${
          dragOver
            ? "border-indigo-500 bg-indigo-950/20 shadow-lg shadow-indigo-500/10"
            : selectedFile
            ? "border-indigo-500/40 bg-slate-900/60"
            : "border-slate-800 bg-slate-900/30 hover:border-slate-700 hover:bg-slate-900/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={handleInputChange}
          disabled={isAnalyzing}
        />

        {isAnalyzing ? (
          <div className="py-6 flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative">
              <div className="h-16 w-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-indigo-400">
                <Sparkles className="h-6 w-6 animate-pulse" />
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-white">Analyzing Resume Intelligence</h3>
              <p className="text-xs text-indigo-400 font-medium animate-pulse">
                {analyzingStep || "Processing document text..."}
              </p>
              <p className="text-[11px] text-slate-500">
                Evaluating claims strictly against {activeJob?.title} requirements
              </p>
            </div>
          </div>
        ) : selectedFile ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
                <FileText className="h-6 w-6" />
              </div>
              <div className="text-left space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white truncate max-w-xs md:max-w-md">
                    {selectedFile.name}
                  </span>
                  <Badge variant="indigo" className="text-[10px]">
                    {selectedFile.name.endsWith(".docx") ? "DOCX" : "PDF"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400">
                  {formatFileSize(selectedFile.size)} &bull; Ready for diagnostic comparison
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="text-xs text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4 mr-1" />
                Change File
              </Button>

              <Button
                type="button"
                variant="glow"
                size="sm"
                disabled={!activeJob}
                onClick={handleSubmit}
                className="text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Analyze Against JD
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <UploadCloud className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">
                Drag & drop your resume, or{" "}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-indigo-400 hover:text-indigo-300 underline font-medium focus:outline-none"
                >
                  browse files
                </button>
              </h3>
              <p className="text-xs text-slate-400">
                Supports PDF or DOCX up to 5 MB. Documents are stored in your private vault with strict zero-trust RLS.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Scanned doc detection
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Evidence quotes verification
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                $0 free tier ready
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
