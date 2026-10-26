import * as React from "react";
import Link from "next/link";
import { Terminal, Shield, Sparkles, CheckCircle2 } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-950 text-slate-100">
      {/* Left / Branding Hero Column (Hidden on mobile) */}
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-slate-800/80 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-24 -mt-24 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/25">
              <Terminal className="h-6 w-6 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">InterviewOS</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Enterprise-Grade Job Description Intelligence
          </div>

          <h2 className="text-3xl font-extrabold text-white tracking-tight leading-snug">
            Stop guessing interview questions. Prepare specifically for the role you applied for.
          </h2>

          <div className="space-y-3 text-sm text-slate-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>Tailored DSA, SQL, and Architecture questions derived from your JD</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>Full PostgreSQL Row Level Security (RLS) & private document isolation</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>Simulated multi-turn AI interview sessions with adaptive evaluation</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 border-t border-slate-800/80 pt-6">
          <span>InterviewOS © 2026. All rights reserved.</span>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Shield className="h-3.5 w-3.5 text-indigo-400" />
            <span>Secure Supabase Auth</span>
          </div>
        </div>
      </div>

      {/* Right / Auth Form Column */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12 relative">
        <div className="w-full max-w-md space-y-8">
          {children}
        </div>
      </div>
    </div>
  );
}
