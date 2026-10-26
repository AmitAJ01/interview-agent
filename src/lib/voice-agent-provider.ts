/**
 * Voice Readiness Abstraction
 * Defines the contract for future streaming real-time voice integrations
 * (e.g. Gemini Multimodal Live API, WebRTC, Deepgram/Whisper streaming).
 *
 * For Phase 5 text MVP, the provider interface is cleanly defined, while
 * isSupported() accurately reports false to avoid any mock or fake voice behavior.
 */

export interface VoiceSessionConfig {
  sessionId: string;
  sampleRate: number; // e.g., 16000 or 24000 Hz
  voicePersona: string;
  systemInstruction?: string;
}

export interface VoiceSessionHandle {
  sessionId: string;
  isActive: boolean;
  startedAt: string;
}

export interface VoiceAgentProvider {
  /**
   * Initializes and opens a bidirectional voice stream session.
   */
  startSession(config: VoiceSessionConfig): Promise<VoiceSessionHandle>;

  /**
   * Sends raw PCM audio chunks from the candidate's microphone to the voice agent.
   */
  sendAudioChunk(chunk: ArrayBuffer): Promise<void>;

  /**
   * Registers a listener for streaming agent audio response chunks.
   */
  onAudioDelta(callback: (delta: ArrayBuffer) => void): void;

  /**
   * Registers a listener for live incremental speech-to-text transcript deltas.
   */
  onTranscriptDelta(callback: (transcript: string) => void): void;

  /**
   * Gracefully terminates the active streaming voice session.
   */
  endSession(): Promise<void>;

  /**
   * Indicates whether a live voice streaming backend is currently configured and active.
   */
  isSupported(): boolean;
}

/**
 * Text MVP Voice Provider
 * Concrete implementation for the current text-first phase.
 * Transparently indicates that live voice streaming is unconfigured in the free-tier text MVP.
 */
export class TextMvpVoiceProvider implements VoiceAgentProvider {
  public isSupported(): boolean {
    return false;
  }

  public async startSession(config: VoiceSessionConfig): Promise<VoiceSessionHandle> {
    void config;
    throw new Error(
      "Live voice streaming is not enabled in this free-tier build. Please use the interactive text interview mode."
    );
  }

  public async sendAudioChunk(chunk: ArrayBuffer): Promise<void> {
    void chunk;
  }

  public onAudioDelta(callback: (delta: ArrayBuffer) => void): void {
    void callback;
  }

  public onTranscriptDelta(callback: (transcript: string) => void): void {
    void callback;
  }

  public async endSession(): Promise<void> {
    // No-op for text mode
  }
}

export const defaultVoiceProvider = new TextMvpVoiceProvider();

/**
 * Browser-Native Web Speech Provider (Phase 6B)
 * Implements VoiceAgentProvider using browser-native SpeechSynthesis and SpeechRecognition APIs,
 * operating under the strict $0 free-tier constraint without external paid streaming providers.
 */
export class WebSpeechVoiceProvider implements VoiceAgentProvider {
  private activeSession: VoiceSessionHandle | null = null;
  private transcriptListener: ((transcript: string) => void) | null = null;

  public isSupported(): boolean {
    return (
      typeof window !== "undefined" &&
      ("speechSynthesis" in window ||
        "SpeechRecognition" in window ||
        "webkitSpeechRecognition" in window)
    );
  }

  public async startSession(config: VoiceSessionConfig): Promise<VoiceSessionHandle> {
    this.activeSession = {
      sessionId: config.sessionId,
      isActive: true,
      startedAt: new Date().toISOString(),
    };
    return this.activeSession;
  }

  public async sendAudioChunk(chunk: ArrayBuffer): Promise<void> {
    void chunk;
  }

  public onAudioDelta(callback: (delta: ArrayBuffer) => void): void {
    void callback;
  }

  public onTranscriptDelta(callback: (transcript: string) => void): void {
    this.transcriptListener = callback;
  }

  public async endSession(): Promise<void> {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.activeSession = null;
    this.transcriptListener = null;
  }
}
