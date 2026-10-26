"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useWorkspace } from "./workspace-context";
import { signOutAction } from "@/lib/auth-actions";
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Code2,
  BotMessageSquare,
  BookOpen,
  Terminal,
  Settings,
  LogOut,
  Layers,
} from "lucide-react";

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function AppSidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { activeJob, setIsCreateModalOpen } = useWorkspace();

  const navItems = [
    {
      title: "Overview",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Job Workspaces",
      href: "/jobs",
      icon: Briefcase,
    },
    {
      title: "Resume Intelligence",
      href: "/resumes",
      icon: FileText,
      badge: "AI Match",
    },
    {
      title: "Technical Practice",
      href: "/practice",
      icon: Code2,
      badge: "DSA/SQL",
    },
    {
      title: "AI Mock Interview",
      href: "/interviews",
      icon: BotMessageSquare,
      badge: "Live Agent",
    },
    {
      title: "Knowledge Base",
      href: "/knowledge",
      icon: BookOpen,
      badge: "RAG",
    },
    {
      title: "Coding Sandbox",
      href: "/code-editor",
      icon: Terminal,
    },
    {
      title: "Settings",
      href: "/settings",
      icon: Settings,
    },
  ];

  return (
    <aside
      className={cn(
        "flex flex-col w-64 border-r border-slate-800/80 bg-slate-950/95 backdrop-blur-xl h-screen select-none",
        className
      )}
    >
      {/* Brand header */}
      <div className="flex items-center gap-3 px-6 h-16 border-b border-slate-800/80">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 shadow-md shadow-indigo-500/20">
          <Terminal className="h-5 w-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-base tracking-tight text-white">InterviewOS</span>
            <span className="rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-400">
              v1.0
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-medium">JD-Driven Prep Engine</p>
        </div>
      </div>

      {/* Active JD Workspace Spotlight */}
      <div className="p-4 mx-3 my-3 rounded-xl bg-gradient-to-b from-slate-900 to-slate-900/60 border border-slate-800/80 shadow-sm">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          <span className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-indigo-400" />
            Active Target JD
          </span>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="text-indigo-400 hover:text-indigo-300 font-bold hover:underline cursor-pointer"
          >
            + New
          </button>
        </div>

        {activeJob ? (
          <div>
            <div className="text-xs font-semibold text-white truncate">
              {activeJob.title}
            </div>
            <div className="text-[11px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
              <span>{activeJob.company}</span>
              <span>•</span>
              <span className="text-emerald-400">{activeJob.seniority_level}</span>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium py-1 block text-left cursor-pointer"
          >
            + Add Target JD Workspace
          </button>
        )}
      </div>

      {/* Main navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Core Platform
        </div>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-all duration-150",
                isActive
                  ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 transition-colors",
                    isActive ? "text-indigo-400" : "text-slate-400 group-hover:text-slate-200"
                  )}
                />
                <span>{item.title}</span>
              </div>
              {item.badge && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider",
                    isActive
                      ? "bg-indigo-500/20 text-indigo-300"
                      : "bg-slate-800 text-slate-400"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* User profile & Sign Out */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800/60">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
              JD
            </div>
            <div className="truncate">
              <p className="text-xs font-medium text-slate-200 truncate">Candidate</p>
              <p className="text-[10px] text-slate-400 truncate">user@interviewos.dev</p>
            </div>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
