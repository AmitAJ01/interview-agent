import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Terminal,
  Sparkles,
  Briefcase,
  FileCheck2,
  BotMessageSquare,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <header className="flex h-16 items-center justify-between border-b border-slate-800/80 px-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/25">
            <Terminal className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">InterviewOS</span>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign In
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="glow" size="sm">
              Explore Demo
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 pt-16 pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-300 mb-6">
          <Sparkles className="h-3.5 w-3.5" />
          The AI-Powered, JD-Driven Interview Preparation Platform
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Turn any target <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Job Description</span> into an offer-ready mastery plan.
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          InterviewOS reverse-engineers tech job postings to diagnose resume gaps, generate role-tailored technical practice, and run adaptive AI mock interviews with structured scorecards.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/signup">
            <Button size="lg" variant="glow" className="w-full sm:w-auto">
              Get Started Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="lg" variant="secondary" className="w-full sm:w-auto">
              Enter Interactive Workspace
            </Button>
          </Link>
        </div>

        {/* Feature Grid Preview */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-4">
              <Briefcase className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Target JD Workspaces</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Create isolated workspaces for each company and role. AI extracts core technologies, requirements, and seniority expectations.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 mb-4">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Resume Gap Diagnostic</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Cross-examine your resume against the target role. Receive truthful bullet improvements and role-specific vetting questions.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 mb-4">
              <BotMessageSquare className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Adaptive AI Interview Agent</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Conduct structured multi-turn mock interviews with state tracking, dynamic follow-ups, time limits, and executive scoring.
            </p>
          </div>
        </div>

        {/* Free-tier & security callout */}
        <div className="mt-12 rounded-xl border border-slate-800 bg-slate-900/30 p-4 max-w-xl mx-auto flex items-center justify-center gap-3 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>PostgreSQL Row Level Security • Server-side AI • $0/mo Free Tier Architecture</span>
        </div>
      </main>
    </div>
  );
}
