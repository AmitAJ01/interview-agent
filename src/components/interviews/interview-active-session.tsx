"use client";

import * as React from "react";
import { InterviewSessionRecord, SubmitTurnInput } from "@/types/interview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import {
  BotMessageSquare,
  User,
  Send,
  Loader2,
  Clock,
  AlertTriangle,
  StopCircle,
} from "lucide-react";

interface InterviewActiveSessionProps {
  session: InterviewSessionRecord;
  onSubmitTurn: (input: SubmitTurnInput) => Promise<void>;
  onAbandonSession: (sessionId: string) => Promise<void>;
  isProcessingTurn: boolean;
}

export function InterviewActiveSession({
  session,
  onSubmitTurn,
  onAbandonSession,
  isProcessingTurn,
}: InterviewActiveSessionProps) {
  const [candidateText, setCandidateText] = React.useState("");
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [showAbandonModal, setShowAbandonModal] = React.useState(false);
  const [isAbandoning, setIsAbandoning] = React.useState(false);
  const transcriptEndRef = React.useRef<HTMLDivElement | null>(null);

  // Timer effect
  React.useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll to bottom of transcript
  React.useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session.turns, isProcessingTurn]);

  const turns = session.turns || [];
  const currentCandidateTurnNumber = turns.length + 1;
  const totalTurns = session.interview_plan.total_turns;
  const currentStageIndex = Math.min(totalTurns, Math.ceil(turns.length / 2));

  const formatTimer = (totalSecs: number): string => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async () => {
    if (!candidateText.trim() || isProcessingTurn) return;

    const answer = candidateText;
    setCandidateText("");

    await onSubmitTurn({
      session_id: session.id,
      turn_number: currentCandidateTurnNumber,
      candidate_answer: answer,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleConfirmAbandon = async () => {
    setIsAbandoning(true);
    try {
      await onAbandonSession(session.id);
      setShowAbandonModal(false);
    } finally {
      setIsAbandoning(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[600px] rounded-2xl border border-slate-800 bg-slate-900/60 shadow-2xl overflow-hidden animate-in fade-in duration-300">
      {/* Session Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 px-6 border-b border-slate-800 bg-slate-950/80 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
            <BotMessageSquare className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">
                {session.interview_plan.persona}
              </span>
              <Badge variant="indigo" className="text-[10px]">
                Live Turn {currentStageIndex} of {totalTurns}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-400">
              Target: <strong className="text-slate-300 font-medium">{session.job_title}</strong> at {session.job_company}
            </p>
          </div>
        </div>

        {/* Live Metrics: Elapsed Timer & Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300">
            <Clock className="h-3.5 w-3.5 text-indigo-400" />
            <span>{formatTimer(elapsedSeconds)}</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-500">{session.target_duration_mins}m</span>
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowAbandonModal(true)}
            className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/20 h-8 px-2.5"
          >
            <StopCircle className="h-3.5 w-3.5 mr-1" />
            End Session
          </Button>
        </div>
      </div>

      {/* Transcript Chat Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-950/30">
        {turns.map((t) => {
          const isAgent = t.speaker === "agent";
          return (
            <div
              key={t.id}
              className={`flex gap-3.5 max-w-3xl ${
                isAgent ? "mr-auto" : "ml-auto flex-row-reverse"
              }`}
            >
              {/* Avatar Icon */}
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl border shrink-0 text-xs font-bold ${
                  isAgent
                    ? "bg-indigo-600/10 text-indigo-400 border-indigo-500/20"
                    : "bg-emerald-600/10 text-emerald-400 border-emerald-500/20"
                }`}
              >
                {isAgent ? <BotMessageSquare className="h-4 w-4" /> : <User className="h-4 w-4" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`space-y-1 p-4 rounded-2xl text-xs leading-relaxed ${
                  isAgent
                    ? "bg-slate-900 border border-slate-800 text-slate-200 shadow-sm"
                    : "bg-indigo-950/40 border border-indigo-500/30 text-white shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-[10px] text-slate-500 pb-1 border-b border-slate-800/60">
                  <span className="font-semibold uppercase tracking-wider text-slate-400">
                    {isAgent ? session.interview_plan.persona : "Candidate Response"}
                  </span>
                  <span>Turn {t.turn_number}</span>
                </div>

                <div className="whitespace-pre-wrap pt-1 font-sans">{t.content}</div>
              </div>
            </div>
          );
        })}

        {/* Evaluating Thinking Bubble */}
        {isProcessingTurn && (
          <div className="flex gap-3.5 max-w-3xl mr-auto animate-in fade-in duration-300">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shrink-0">
              <BotMessageSquare className="h-4 w-4" />
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-indigo-300 flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              <span>Interviewer is evaluating your response and formulating the next follow-up...</span>
            </div>
          </div>
        )}

        <div ref={transcriptEndRef} />
      </div>

      {/* Answer Submission Input Bar */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-2 shrink-0">
        <div className="relative">
          <textarea
            rows={3}
            value={candidateText}
            onChange={(e) => setCandidateText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isProcessingTurn}
            placeholder="Type your response here... (Press Ctrl + Enter to submit)"
            className="w-full rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 pr-28 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none leading-relaxed"
          />

          <div className="absolute right-3 bottom-3 flex items-center gap-2">
            <span className="text-[10px] text-slate-500 hidden sm:inline">
              Ctrl + Enter
            </span>
            <Button
              size="sm"
              variant="glow"
              onClick={handleSubmit}
              disabled={!candidateText.trim() || isProcessingTurn}
              className="h-8 px-3 text-xs font-semibold"
            >
              {isProcessingTurn ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Send className="h-3.5 w-3.5 mr-1" />
                  Submit
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
          <span>
            Be specific with trade-offs, architecture choices, and failure modes.
          </span>
          <span>{candidateText.trim().split(/\s+/).filter(Boolean).length} words</span>
        </div>
      </div>

      {/* Abandon Confirmation Modal */}
      <Modal
        isOpen={showAbandonModal}
        onClose={() => setShowAbandonModal(false)}
        title="End Interview Session Early?"
        description="Are you sure you want to end this interview session? Your progress and transcript up to this point will be archived."
      >
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              Ending early will conclude the live agent loop. You can review the partial transcript or start a new session.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAbandonModal(false)}
              disabled={isAbandoning}
            >
              Resume Interview
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmAbandon}
              disabled={isAbandoning}
            >
              {isAbandoning ? "Ending Session..." : "Confirm & End"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
