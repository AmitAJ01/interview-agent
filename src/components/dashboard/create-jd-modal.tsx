"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./workspace-context";
import { SeniorityLevel } from "@/types/role-profile";
import { Sparkles, AlertCircle } from "lucide-react";

export function CreateJDModal() {
  const { isCreateModalOpen, setIsCreateModalOpen, createJob } = useWorkspace();

  const [title, setTitle] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [location, setLocation] = React.useState("Remote");
  const [seniority, setSeniority] = React.useState<SeniorityLevel>("Senior");
  const [rawText, setRawText] = React.useState("");

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const resetForm = () => {
    setTitle("");
    setCompany("");
    setLocation("Remote");
    setSeniority("Senior");
    setRawText("");
    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      setIsCreateModalOpen(false);
    }
  };

  const validateClient = (): boolean => {
    const errors: Record<string, string> = {};

    if (!title.trim()) {
      errors.title = "Job title is required.";
    } else if (title.trim().length < 2) {
      errors.title = "Job title must be at least 2 characters.";
    }

    if (!company.trim()) {
      errors.company = "Company name is required.";
    }

    if (!rawText.trim()) {
      errors.raw_text = "Job description text is required.";
    } else if (rawText.trim().length < 20) {
      errors.raw_text = "Job description must be at least 20 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateClient()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await createJob({
        title: title.trim(),
        company: company.trim(),
        location: location.trim() || "Remote",
        employment_type: "Full-time",
        seniority_level: seniority,
        raw_text: rawText.trim(),
      });

      if (res.success) {
        resetForm();
      } else {
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        setFormError(res.error || "Failed to create workspace. Please verify your inputs.");
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isCreateModalOpen}
      onClose={handleClose}
      title="Create Job Description Workspace"
      description="Paste a target job posting. InterviewOS will isolate this role and derive tailored preparation topics."
      className="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300 border border-rose-500/20">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Job Title"
            placeholder="e.g. Senior Backend Engineer"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (fieldErrors.title) {
                setFieldErrors((prev) => ({ ...prev, title: "" }));
              }
            }}
            error={fieldErrors.title}
            required
            disabled={isSubmitting}
          />
          <Input
            label="Company"
            placeholder="e.g. Stripe, OpenAI, Google"
            value={company}
            onChange={(e) => {
              setCompany(e.target.value);
              if (fieldErrors.company) {
                setFieldErrors((prev) => ({ ...prev, company: "" }));
              }
            }}
            error={fieldErrors.company}
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Seniority Level
            </label>
            <select
              value={seniority}
              onChange={(e) => setSeniority(e.target.value as SeniorityLevel)}
              disabled={isSubmitting}
              className="flex h-10 w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-sm text-slate-100 shadow-inner focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
            >
              <option value="Junior">Junior (0-2 years)</option>
              <option value="Mid-Level">Mid-Level (2-5 years)</option>
              <option value="Senior">Senior (5-8 years)</option>
              <option value="Staff">Staff / Principal (8+ years)</option>
              <option value="Engineering Manager">Engineering Manager</option>
            </select>
          </div>

          <Input
            label="Location (Optional)"
            placeholder="e.g. Remote / San Francisco, CA"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Full Job Description
            </label>
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-indigo-400" />
              Automated Skill & Topic Extraction
            </span>
          </div>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              if (fieldErrors.raw_text) {
                setFieldErrors((prev) => ({ ...prev, raw_text: "" }));
              }
            }}
            placeholder="Paste the complete job description, duties, qualifications, and tech stack here..."
            disabled={isSubmitting}
            className={`w-full rounded-lg border bg-slate-900/90 p-3 text-xs font-mono text-slate-100 placeholder:text-slate-500 shadow-inner focus:outline-none focus:ring-2 resize-none disabled:opacity-50 ${
              fieldErrors.raw_text
                ? "border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-700/80 focus:border-indigo-500 focus:ring-indigo-500/20"
            }`}
            required
          />
          {fieldErrors.raw_text && (
            <p className="text-xs font-medium text-rose-400">{fieldErrors.raw_text}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            disabled={isSubmitting}
            variant="glow"
          >
            {isSubmitting ? "Saving..." : "Create Workspace"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
