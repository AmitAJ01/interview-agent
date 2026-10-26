"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { isSupabaseConfigured, isGeminiConfigured } from "@/lib/env";
import { Sparkles, Database } from "lucide-react";

export default function SettingsPage() {
  const isSupabaseLive = isSupabaseConfigured();
  const isGeminiLive = isGeminiConfigured();

  const [fullName, setFullName] = React.useState("Candidate User");
  const [targetRole, setTargetRole] = React.useState("Senior Full-Stack Engineer");
  const [experience, setExperience] = React.useState("5");
  const [saved, setSaved] = React.useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Settings & Environment Status
        </h1>
        <p className="text-xs text-slate-400">
          Manage your candidate profile and inspect external service connectivity.
        </p>
      </div>

      {saved && (
        <Alert variant="success" title="Settings Saved">
          Your profile preferences have been updated.
        </Alert>
      )}

      {/* Cloud & AI Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Free-Tier Infrastructure Health</CardTitle>
          <CardDescription>
            InterviewOS is engineered for $0 monthly development cost using free-tier services.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
            <div className="flex items-center gap-3">
              <Database className="h-4 w-4 text-indigo-400" />
              <div>
                <span className="font-semibold text-white">Supabase Auth & PostgreSQL</span>
                <p className="text-[11px] text-slate-400">Database, RLS isolation & private resume storage</p>
              </div>
            </div>
            {isSupabaseLive ? (
              <Badge variant="success">Connected (Live)</Badge>
            ) : (
              <Badge variant="warning">Demo Mode (Local Mock)</Badge>
            )}
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <div>
                <span className="font-semibold text-white">Google Gemini API</span>
                <p className="text-[11px] text-slate-400">Server-side LLM for JD analysis and mock interviews</p>
              </div>
            </div>
            {isGeminiLive ? (
              <Badge variant="success">Configured</Badge>
            ) : (
              <Badge variant="warning">Fallback Mode</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Profile Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Candidate Profile Preferences</CardTitle>
          <CardDescription>
            These attributes calibrate the baseline difficulty and expectations for AI evaluations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input
                label="Primary Target Role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Years of Experience"
                type="number"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              />
              <Input
                label="Core Stack"
                defaultValue="TypeScript, Node.js, React, PostgreSQL"
                helperText="Comma-separated competencies"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="default" size="sm">
                Save Preferences
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
