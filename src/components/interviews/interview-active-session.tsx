"use client";

import * as React from "react";
import { InterviewSessionRecord, SubmitTurnInput } from "@/types/interview";
import { getPersonaDefinition } from "@/lib/interviews/persona-config";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useVoiceInterviewer } from "@/hooks/use-voice-interviewer";
import {
  BotMessageSquare,
  User,
  Send,
  Loader2,
  Clock,
  AlertTriangle,
  StopCircle,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  Radio,
  Sparkles,
} from "lucide-react";

interface InterviewActiveSessionProps {
  session: InterviewSessionRecord;
  onSubmitTurn: (input: SubmitTurnInput) => Promise<void>;
  onAbandonSession: (sessionId: string) => Promise<void>;
  isProcessingTurn: boolean;
}

function formatAgentAction(action: string): string {
  switch (action) {
    case "give_hint":
      return "💡 Mentor Hint";
    case "ask_counterexample":
      return "⚡ Counterexample Challenge";
    case "request_tradeoff":
      return "⚖️ Probing Trade-Offs";
    case "request_complexity":
      return "⏱️ Probing Complexity";
    case "probe_deeper":
      return "🔍 Deep Dive";
    case "clarify_ambiguity":
      return "❓ Clarification";
    case "move_to_next_topic":
      return "➡️ Topic Transition";
    case "finish_interview":
      return "🏁 Debrief Wrap-Up";
    default:
      return action;
  }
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

  const personaKey = session.interviewer_persona || session.interview_plan?.interviewer_persona || "realistic_sde";
  const personaDef = getPersonaDefinition(personaKey);

  const {
    isRecognitionSupported,
    isVoiceMode,
    setIsVoiceMode,
    isSpeaking,
    isListening,
    speechError,
    clearSpeechError,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  } = useVoiceInterviewer();

  const lastSpokenTurnId = React.useRef<string | null>(null);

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

  // Voice Delivery: Automatically speak new agent questions if Voice Mode is active
  React.useEffect(() => {
    if (!isVoiceMode) return;

    const turnsList = session.turns || [];
    const latestTurn = turnsList[turnsList.length - 1];

    if (
      latestTurn &&
      latestTurn.speaker === "agent" &&
      latestTurn.id !== lastSpokenTurnId.current
    ) {
      lastSpokenTurnId.current = latestTurn.id;
      speak(latestTurn.content);
    }
  }, [session.turns, isVoiceMode, speak]);

  const handleRepeatQuestion = React.useCallback(() => {
    const turnsList = session.turns || [];
    const latestAgentTurn = [...turnsList].reverse().find((t) => t.speaker === "agent");
    if (latestAgentTurn) {
      speak(latestAgentTurn.content);
    }
  }, [session.turns, speak]);

  const handleToggleRecording = () => {
    if (isListening) {
      stopListening();
    } else {
      const base = candidateText.trim();
      startListening((spokenChunk) => {
        setCandidateText(base ? `${base} ${spokenChunk}` : spokenChunk);
      });
    }
  };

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

    stopSpeaking();
    stopListening();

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
    stopSpeaking();
    stopListening();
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
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-white">
                {session.interview_plan.persona}
              </span>
              <Badge variant="indigo" className="text-[10px]">
                Live Turn {currentStageIndex} of {totalTurns}
              </Badge>
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border ${personaDef.badgeColor}`}>
                {personaDef.shortTitle}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Target: <strong className="text-slate-300 font-medium">{session.job_title}</strong> at {session.job_company}
            </p>
          </div>
        </div>

        {/* Live Metrics: Elapsed Timer & Controls */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Speaking Indicator & Stop Button */}
          {isSpeaking && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs animate-pulse">
              <Radio className="h-3 w-3 text-indigo-400 animate-spin" />
              <span className="hidden sm:inline">Speaking...</span>
              <button
                type="button"
                onClick={stopSpeaking}
                className="ml-1 text-[10px] text-slate-400 hover:text-white bg-slate-800/80 px-1.5 py-0.5 rounded flex items-center gap-0.5"
                title="Stop Speaking"
              >
                <Square className="h-2.5 w-2.5 inline" /> Stop
              </button>
            </div>
          )}

          {/* Repeat Question Button */}
          <Button
            size="sm"
            variant="ghost"
            onClick={handleRepeatQuestion}
            disabled={isProcessingTurn}
            className="text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 h-8 px-2.5"
            title="Repeat interviewer question"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1 text-indigo-400" />
            <span className="hidden sm:inline">Repeat Question</span>
          </Button>

          {/* Voice Mode Toggle */}
          <Button
            size="sm"
            variant={isVoiceMode ? "secondary" : "ghost"}
            onClick={() => {
              if (isSpeaking) stopSpeaking();
              setIsVoiceMode(!isVoiceMode);
            }}
            className={`text-xs h-8 px-2.5 ${
              isVoiceMode
                ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
            title={
              isVoiceMode
                ? "Voice Mode is ON. Click to switch to text-only mode."
                : "Voice Mode is OFF. Click to enable spoken interviewer questions."
            }
          >
            {isVoiceMode ? (
              <>
                <Volume2 className="h-3.5 w-3.5 mr-1 text-indigo-400" />
                <span className="hidden md:inline">Voice Mode</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 mr-1 text-slate-500" />
                <span className="hidden md:inline">Text Mode</span>
              </>
            )}
          </Button>

          {/* Elapsed Timer */}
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
                className={`space-y-1.5 p-4 rounded-2xl text-xs leading-relaxed ${
                  isAgent
                    ? `bg-slate-900 border border-slate-800 text-slate-200 shadow-sm ${personaDef.avatarBorder}`
                    : "bg-indigo-950/40 border border-indigo-500/30 text-white shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-[10px] text-slate-500 pb-1.5 border-b border-slate-800/60 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold uppercase tracking-wider text-slate-400">
                      {isAgent ? session.interview_plan.persona : "Candidate Response"}
                    </span>
                    {isAgent && t.turn_evaluation?.action_selected && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        {formatAgentAction(t.turn_evaluation.action_selected)}
                      </span>
                    )}
                  </div>
                  <span>Turn {t.turn_number}</span>
                </div>

                <div className="whitespace-pre-wrap pt-1 font-sans">{t.content}</div>

                {/* Grounded RAG Citations & Tool Execution Records */}
                {isAgent && t.turn_evaluation && (
                  <div className="pt-2 mt-2 border-t border-slate-800/60 space-y-1.5">
                    {t.turn_evaluation.grounded_citations && t.turn_evaluation.grounded_citations.length > 0 && (
                      <div className="p-2 rounded-lg bg-indigo-950/30 border border-indigo-500/20 text-[11px] text-slate-300 space-y-1">
                        <span className="text-[10px] font-semibold uppercase text-indigo-400 flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          Source-Grounded Technical Context:
                        </span>
                        {t.turn_evaluation.grounded_citations.map((c, i) => (
                          <div key={i} className="text-slate-300 pl-1 border-l-2 border-indigo-500/40">
                            <strong className="text-white">{c.source_title}:</strong> &ldquo;{c.quote_snippet}&rdquo;
                          </div>
                        ))}
                      </div>
                    )}

                    {t.turn_evaluation.tools_executed && t.turn_evaluation.tools_executed.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono flex-wrap">
                        <span className="text-slate-400">Tools:</span>
                        {t.turn_evaluation.tools_executed.map((te, idx) => (
                          <span
                            key={idx}
                            className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300"
                            title={te.output_summary}
                          >
                            {te.tool_name} ({te.execution_time_ms}ms)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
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
        {/* Speech Error Notice */}
        {speechError && (
          <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span>{speechError}</span>
            </div>
            <button
              type="button"
              onClick={clearSpeechError}
              className="text-[11px] text-amber-400 hover:text-white underline ml-3 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="relative">
          <textarea
            rows={3}
            value={candidateText}
            onChange={(e) => setCandidateText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isProcessingTurn}
            placeholder={
              isListening
                ? "Listening... Speak your answer. (You can edit the transcript before submitting)"
                : "Type your response or click 'Speak Answer' to dictate... (Press Ctrl + Enter to submit)"
            }
            className={`w-full rounded-xl border bg-slate-900/80 p-3.5 pr-44 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 resize-none leading-relaxed transition-colors ${
              isListening
                ? "border-rose-500/50 focus:border-rose-500 focus:ring-rose-500/30 bg-rose-950/10"
                : "border-slate-800 focus:border-indigo-500 focus:ring-indigo-500"
            }`}
          />

          <div className="absolute right-3 bottom-3 flex items-center gap-2">
            {/* Candidate Voice Input Trigger (Explicit candidate click required - NEVER auto-records) */}
            {isRecognitionSupported && (
              <Button
                type="button"
                size="sm"
                variant={isListening ? "destructive" : "secondary"}
                onClick={handleToggleRecording}
                disabled={isProcessingTurn}
                className={`h-8 px-2.5 text-xs font-medium transition-all ${
                  isListening
                    ? "bg-rose-600 text-white hover:bg-rose-700 animate-pulse"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700"
                }`}
                title={
                  isListening
                    ? "Stop recording. (Transcript remains in textarea for review)"
                    : "Speak your answer using browser speech recognition"
                }
              >
                {isListening ? (
                  <>
                    <MicOff className="h-3.5 w-3.5 mr-1" />
                    <span>Stop Recording</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 mr-1 text-indigo-400" />
                    <span className="hidden sm:inline">Speak</span>
                  </>
                )}
              </Button>
            )}

            <span className="text-[10px] text-slate-500 hidden md:inline">
              Ctrl + Enter
            </span>

            {/* Explicit Submission Button (NEVER auto-submits on speech end) */}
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
            {isListening ? (
              <span className="text-rose-400 font-medium flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping inline-block" />
                Transcribing your speech in real-time. Edit any words before submitting.
              </span>
            ) : (
              "Be specific with trade-offs, architecture choices, and failure modes."
            )}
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
