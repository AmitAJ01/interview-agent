"use client";

import * as React from "react";
import { useWorkspace } from "./workspace-context";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/env";
import {
  Menu,
  X,
  Plus,
  Layers,
  ChevronDown,
  Info,
  ShieldCheck,
} from "lucide-react";
import { AppSidebar } from "./app-sidebar";

export function AppHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = React.useState(false);
  const [showConfigModal, setShowConfigModal] = React.useState(false);
  const { jobDescriptions, activeJob, setActiveJobId, setIsCreateModalOpen } = useWorkspace();

  const isConfigured = isSupabaseConfigured();

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-4 md:px-6 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Active JD Workspace Selector */}
          <div className="relative">
            <button
              onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 hover:text-white transition-all cursor-pointer shadow-sm"
            >
              <Layers className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
              <span className="font-semibold text-white max-w-[140px] sm:max-w-[200px] truncate">
                {activeJob ? `${activeJob.company} • ${activeJob.title}` : "Select JD Workspace"}
              </span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {workspaceMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setWorkspaceMenuOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-72 rounded-xl border border-slate-800 bg-slate-900 p-2 shadow-2xl z-50 animate-in fade-in-50 zoom-in-95">
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Switch JD Workspace
                  </div>
                  <div className="mt-1 space-y-1 max-h-56 overflow-y-auto">
                    {jobDescriptions.length === 0 ? (
                      <div className="px-2.5 py-3 text-xs text-slate-400 text-center">
                        No workspaces saved yet
                      </div>
                    ) : (
                      jobDescriptions.map((job) => (
                        <button
                          key={job.id}
                          onClick={() => {
                            setActiveJobId(job.id);
                            setWorkspaceMenuOpen(false);
                          }}
                          className={`w-full flex flex-col text-left px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                            activeJob?.id === job.id
                              ? "bg-indigo-600/20 text-indigo-200 border border-indigo-500/30 font-medium"
                              : "text-slate-300 hover:bg-slate-800"
                          }`}
                        >
                          <span className="font-medium text-white truncate">{job.title}</span>
                          <span className="text-[10px] text-slate-400">
                            {job.company} • {job.seniority_level}
                          </span>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-800">
                    <button
                      onClick={() => {
                        setWorkspaceMenuOpen(false);
                        setIsCreateModalOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add New Job Description
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2.5">
          {/* Free-tier / Environment status indicator */}
          {!isConfigured ? (
            <button
              onClick={() => setShowConfigModal(true)}
              className="flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 transition-all cursor-pointer"
            >
              <Info className="h-3.5 w-3.5 text-amber-400" />
              <span>Demo Mode</span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Supabase Connected</span>
            </div>
          )}

          {/* Quick Create JD */}
          <Button
            size="sm"
            variant="default"
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add JD</span>
          </Button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80%] h-full z-10 animate-in slide-in-from-left duration-200">
            <AppSidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Supabase Configuration Modal (Informative for User) */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setShowConfigModal(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl z-10">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Info className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">Preview / Demo Mode Active</h3>
                  <p className="text-xs text-slate-400">Zero-configuration free tier testing</p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
              <p>
                You are currently running <strong>InterviewOS</strong> in zero-configuration Demo Mode with complete interactive state and realistic sample data.
              </p>
              <div className="rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-300 border border-slate-800">
                <p className="text-slate-500"># To connect your own $0 free Supabase project:</p>
                <p className="mt-1">1. Copy <span className="text-indigo-400">.env.example</span> to <span className="text-indigo-400">.env.local</span></p>
                <p>2. Paste your Supabase project URL & anon key</p>
                <p>3. Execute migration SQL in Supabase SQL Editor</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button size="sm" onClick={() => setShowConfigModal(false)}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
