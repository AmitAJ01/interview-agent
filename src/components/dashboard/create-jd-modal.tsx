"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./workspace-context";
import { Sparkles } from "lucide-react";

export function CreateJDModal() {
  const { isCreateModalOpen, setIsCreateModalOpen, addJobDescription } = useWorkspace();
  const [title, setTitle] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [location, setLocation] = React.useState("Remote");
  const [seniority, setSeniority] = React.useState("Senior");
  const [rawText, setRawText] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !rawText.trim()) {
      setError("Please fill in Job Title, Company, and Job Description content.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    // Quick regex skill extraction for instant UI feedback
    const commonSkills = [
      "React", "TypeScript", "JavaScript", "Python", "Go", "Java", "C++", "Rust",
      "PostgreSQL", "SQL", "Redis", "Kafka", "AWS", "Docker", "Kubernetes", "GraphQL",
      "System Design", "Distributed Systems", "Algorithms", "Next.js", "Node.js"
    ];
    const detectedSkills = commonSkills.filter(skill => 
      rawText.toLowerCase().includes(skill.toLowerCase())
    );

    addJobDescription({
      user_id: "current-user",
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      employment_type: "Full-time",
      seniority_level: seniority,
      status: "active",
      raw_text: rawText.trim(),
      parsed_skills: detectedSkills.length > 0 ? detectedSkills : ["Software Engineering", "Full-Stack"],
      requirements: [
        "Strong engineering fundamentals and technical problem solving",
        "Experience collaborating with cross-functional product teams",
      ],
    });

    setIsSubmitting(false);
    setIsCreateModalOpen(false);

    // Reset form
    setTitle("");
    setCompany("");
    setRawText("");
  };

  return (
    <Modal
      isOpen={isCreateModalOpen}
      onClose={() => setIsCreateModalOpen(false)}
      title="Create Job Description Workspace"
      description="Paste a target job posting to tailor your resume analysis, technical practice, and mock interviews."
      className="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-400 border border-rose-500/20">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Job Title"
            placeholder="e.g. Senior Backend Engineer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            label="Company"
            placeholder="e.g. Stripe, OpenAI, Google"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Seniority Level
            </label>
            <select
              value={seniority}
              onChange={(e) => setSeniority(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-sm text-slate-100 shadow-inner focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="Junior">Junior (0-2 years)</option>
              <option value="Mid-Level">Mid-Level (2-5 years)</option>
              <option value="Senior">Senior (5-8 years)</option>
              <option value="Staff">Staff / Principal (8+ years)</option>
              <option value="Engineering Manager">Engineering Manager</option>
            </select>
          </div>

          <Input
            label="Location"
            placeholder="e.g. Remote / San Francisco, CA"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Raw Job Description Text
            </label>
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-indigo-400" />
              AI auto-extracts requirements & skills
            </span>
          </div>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste the complete job description, duties, qualifications, and tech stack here..."
            className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 p-3 text-sm text-slate-100 placeholder:text-slate-500 shadow-inner focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none font-mono text-xs"
            required
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setIsCreateModalOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} variant="glow">
            Create Workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
}
