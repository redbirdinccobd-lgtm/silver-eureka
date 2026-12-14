import React, { useState, useRef, useEffect, useCallback } from 'react';
import { getApiUrl, queryLiveScreenAgent, ScreenAgentResponse } from '../../lib/ai';

export type AdminTabKey =
  | 'documents'
  | 'finance'
  | 'hr'
  | 'suppliers'
  | 'inquiries'
  | 'ai_agent'
  | 'registry'
  | 'access'
  | 'hosting';

interface LiveAIAgentProps {
  opsContext: {
    inquiriesCount: number;
    hrEmployeesCount: number;
    hrPendingLeaves: number;
    hrMonthlyPayrollUSD: number;
    ordersCount: number;
    orderBookUSD: number;
    balanceDueUSD: number;
    verifiedDocsCount: number;
    suppliersCount?: number;
    avgSupplierScore?: number;
  };
  onNavigateTab: (tab: AdminTabKey) => void;
}

interface AgentFeedItem {
  id: string;
  timestamp: string;
  prompt: string;
  thumbnailUrl?: string;
  response?: ScreenAgentResponse;
  error?: string;
}

const PERSONAS = [
  'Export Operations Director',
  'Finance & L/C Auditor',
  'HR & Payroll Controller',
  'Customs & Compliance Specialist'
];

const LiveAIAgent: React.FC<LiveAIAgentProps> = ({ opsContext, onNavigateTab }) => {
  // Screen Share State
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [uploadedFrameUrl, setUploadedFrameUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Agent Settings State
  const [rolePersona, setRolePersona] = useState<string>(PERSONAS[0]);
  const [autoWatchIntervalSec, setAutoWatchIntervalSec] = useState<number>(0); // 0 = manual
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState<boolean>(true);
  const [injectOpsContext, setInjectOpsContext] = useState<boolean>(true);
  const [serverHealth, setServerHealth] = useState<{ checked: boolean; aiConfigured: boolean }>({
    checked: false,
    aiConfigured: false
  });

  // Console & Command State
  const [commandInput, setCommandInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [feed, setFeed] = useState<AgentFeedItem[]>([]);

  useEffect(() => {
    fetch(getApiUrl('/api/health'))
      .then((r) => r.json())
      .then((d) => setServerHealth({ checked: true, aiConfigured: Boolean(d.aiConfigured) }))
      .catch(() => setServerHealth({ checked: true, aiConfigured: false }));

    return () => {
      stopScreenShare();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopScreenShare = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsSharingScreen(false);
  }, []);

  const startScreenShare = async () => {
    setShareError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setShareError('Screen sharing API is unavailable in this browser context. You can upload a workspace screenshot below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15 },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          stopScreenShare();
        });
      }

      setUploadedFrameUrl(null);
      setIsSharingScreen(true);
    } catch (err: any) {
      console.warn('Screen share permission declined or blocked:', err);
      setShareError(
        err?.message?.includes('Permission') || err?.name === 'NotAllowedError'
          ? 'Screen share was cancelled or blocked by the embed frame. You can grant permission, open the portal directly in its own tab, or attach a live snapshot.'
          : err?.message || 'Unable to start screen capture.'
      );
    }
  };

  const captureLiveFrame = (): string | undefined => {
    if (isSharingScreen && videoRef.current && canvasRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const maxWidth = 1280;
      const scale = Math.min(1, maxWidth / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.82);
      }
    }
    if (uploadedFrameUrl) {
      return uploadedFrameUrl;
    }
    return undefined;
  };

  const speakText = (text: string) => {
    if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis restrictions
    }
  };

  const runAgentAnalysis = useCallback(
    async (customPrompt?: string) => {
      if (analyzing) return;
      const instruction =
        (customPrompt ?? commandInput).trim() ||
        'Inspect the shared screen and live Redbird telemetry. Summarize what is visible and recommend the highest-priority next action.';

      const capturedDataUrl = captureLiveFrame();
      const entryId = `AG-${Date.now()}`;
      const timestamp = new Date().toLocaleTimeString();

      setAnalyzing(true);
      if (!customPrompt) setCommandInput('');

      try {
        const result = await queryLiveScreenAgent({
          instruction,
          rolePersona,
          imageBase64: capturedDataUrl,
          mimeType: capturedDataUrl?.startsWith('data:image/png') ? 'image/png' : 'image/jpeg',
          opsContext: injectOpsContext ? opsContext : undefined
        });

        setFeed((prev) => [
          {
            id: entryId,
            timestamp,
            prompt: instruction,
            thumbnailUrl: capturedDataUrl,
            response: result
          },
          ...prev
        ]);

        speakText(`${result.observation} ${result.answer}`);
      } catch (err: any) {
        setFeed((prev) => [
          {
            id: entryId,
            timestamp,
            prompt: instruction,
            thumbnailUrl: capturedDataUrl,
            error: err?.message || 'AI Agent failed to analyze live feed.'
          },
          ...prev
        ]);
      } finally {
        setAnalyzing(false);
      }
    },
    [analyzing, commandInput, rolePersona, injectOpsContext, opsContext, isSharingScreen, uploadedFrameUrl, voiceOutputEnabled]
  );

  // Auto-Watch Loop when Screen Share is active and interval > 0
  useEffect(() => {
    if (!isSharingScreen || autoWatchIntervalSec <= 0) return;
    const timer = setInterval(() => {
      runAgentAnalysis('Continuous Auto-Watch check: report any visible changes, risks, or next step on screen.');
    }, autoWatchIntervalSec * 1000);
    return () => clearInterval(timer);
  }, [isSharingScreen, autoWatchIntervalSec, runAgentAnalysis]);

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        stopScreenShare();
        setUploadedFrameUrl(reader.result);
        setShareError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVoiceCommand = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setShareError('Voice dictation is not supported in this browser. Type your command below.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setIsListeningVoice(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setCommandInput(transcript);
      setIsListeningVoice(false);
      if (transcript) {
        runAgentAnalysis(transcript);
      }
    };
    recognition.onerror = () => setIsListeningVoice(false);
    recognition.onend = () => setIsListeningVoice(false);
    recognition.start();
  };

  return (
    <main className="flex-1 min-w-0 space-y-6">
      {/* Header & Agent Controls */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#12A9C9]">
              Multimodal Live Vision Console
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                isSharingScreen
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                  : 'bg-[#071426] text-slate-400 border border-white/10'
              }`}
            >
              {isSharingScreen ? '● SCREEN LIVE' : 'STANDBY'}
            </span>
            {serverHealth.checked && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  serverHealth.aiConfigured
                    ? 'bg-[#12A9C9]/20 text-[#12A9C9]'
                    : 'bg-[#E99A26]/20 text-[#E99A26]'
                }`}
              >
                {serverHealth.aiConfigured ? 'GEMINI ENGINE READY' : 'GEMINI KEY MISSING IN SECRETS'}
              </span>
            )}
          </div>
          <h3 className="text-2xl font-bold text-white font-display">
            Live AI Operations Agent & On-Screen Share
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Share any window, Excel sheet, L/C document, or browser tab in real time so the Redbird AI Agent can watch, advise, and route actions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isSharingScreen ? (
            <button
              onClick={startScreenShare}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#12A9C9] to-[#0f7e96] hover:opacity-95 text-[#071426] text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-[#12A9C9]/25"
            >
              Start Real-Time Screen Share
            </button>
          ) : (
            <button
              onClick={stopScreenShare}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg"
            >
              Stop Screen Share
            </button>
          )}
          <button
            onClick={() => runAgentAnalysis()}
            disabled={analyzing}
            className="px-4 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider"
          >
            {analyzing ? 'Analyzing Frame...' : 'Inspect Now'}
          </button>
        </div>
      </div>

      {shareError && (
        <div className="p-4 rounded-xl bg-[#E99A26]/15 border border-[#E99A26]/30 text-[#E99A26] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>{shareError}</span>
          <label className="px-3.5 py-2 rounded-lg bg-[#071426] text-white font-bold cursor-pointer border border-white/10 shrink-0">
            Attach Snapshot Frame
            <input type="file" accept="image/*" onChange={handleScreenshotUpload} className="hidden" />
          </label>
        </div>
      )}

      {/* Workspace Grid: Left Live Screen Monitor + Settings | Right Command & Action Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Screen Preview + Agent Settings */}
        <div className="xl:col-span-6 space-y-5">
          {/* Live Screen Monitor */}
          <div className="rounded-2xl bg-[#050D18] border border-white/10 overflow-hidden shadow-2xl">
            <div className="px-4 py-2.5 bg-[#071426] border-b border-white/10 flex justify-between items-center text-[11px] font-mono text-slate-400">
              <span>LIVE VIDEO FEED MONITOR</span>
              <div className="flex items-center gap-3">
                <label className="text-[#12A9C9] hover:underline cursor-pointer">
                  Upload Frame
                  <input type="file" accept="image/*" onChange={handleScreenshotUpload} className="hidden" />
                </label>
                <span>Model: gemini-4-hydrogen</span>
              </div>
            </div>

            <div className="aspect-video relative bg-[#071426] flex items-center justify-center overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-contain ${isSharingScreen ? 'block' : 'hidden'}`}
              />
              {!isSharingScreen && uploadedFrameUrl && (
                <img src={uploadedFrameUrl} alt="Uploaded Workspace Frame" className="w-full h-full object-contain" />
              )}
              {!isSharingScreen && !uploadedFrameUrl && (
                <div className="text-center p-8 space-y-3 max-w-sm">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#102647] border border-[#12A9C9]/30 flex items-center justify-center text-2xl">
                    🖥️
                  </div>
                  <p className="text-sm font-bold text-white">No Live Screen Active</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Click <strong className="text-[#12A9C9]">Start Real-Time Screen Share</strong> to let the Redbird AI Agent watch your spreadsheets, buyer L/Cs, or dashboard live.
                  </p>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>

          {/* AI Agent Configuration Settings */}
          <div className="p-5 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h4 className="font-bold text-white uppercase tracking-wider">AI Agent Settings</h4>
              <span className="text-[10px] font-mono text-[#12A9C9]">REAL-TIME CONFIG</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1.5">Active Agent Persona</label>
                <select
                  value={rolePersona}
                  onChange={(e) => setRolePersona(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                >
                  {PERSONAS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1.5">Auto-Watch Screen Interval</label>
                <select
                  value={autoWatchIntervalSec}
                  onChange={(e) => setAutoWatchIntervalSec(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                >
                  <option value={0}>Manual Trigger Only</option>
                  <option value={5}>Continuous: Every 5s</option>
                  <option value={10}>Continuous: Every 10s</option>
                  <option value={15}>Continuous: Every 15s</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={voiceOutputEnabled}
                  onChange={(e) => setVoiceOutputEnabled(e.target.checked)}
                  className="rounded accent-[#C86D78]"
                />
                <span>Spoken Voice Briefings</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={injectOpsContext}
                  onChange={(e) => setInjectOpsContext(e.target.checked)}
                  className="rounded accent-[#12A9C9]"
                />
                <span>Sync Live HR, Finance & Inquiry Telemetry</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Command Console & Executable Feed */}
        <div className="xl:col-span-6 p-5 rounded-2xl bg-[#102647]/65 border border-white/[0.08] flex flex-col space-y-4">
          <div className="flex justify-between items-center border-b border-white/10 pb-3">
            <div>
              <h4 className="font-bold text-white text-sm">Executive Command & Vision Log</h4>
              <p className="text-[11px] text-slate-400">
                Context Active: {opsContext.ordersCount} Orders (${opsContext.orderBookUSD.toLocaleString()}) · {opsContext.hrEmployeesCount} Staff · {opsContext.inquiriesCount} Inquiries
              </p>
            </div>
            {feed.length > 0 && (
              <button
                onClick={() => setFeed([])}
                className="text-[11px] text-slate-400 hover:text-white px-2.5 py-1 rounded bg-[#071426] border border-white/10"
              >
                Clear Log
              </button>
            )}
          </div>

          {/* Command Bar */}
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ask the Agent about your shared screen or run an ops check..."
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runAgentAnalysis()}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#12A9C9]"
              />
              <button
                type="button"
                onClick={handleVoiceCommand}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  isListeningVoice
                    ? 'bg-red-600 border-red-400 text-white animate-pulse'
                    : 'bg-[#071426] border-white/10 text-slate-300 hover:text-white'
                }`}
                title="Voice Command"
              >
                {isListeningVoice ? 'Listening...' : 'Voice'}
              </button>
              <button
                type="button"
                onClick={() => runAgentAnalysis()}
                disabled={analyzing}
                className="px-4 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] disabled:opacity-50 text-white text-xs font-bold uppercase"
              >
                Send
              </button>
            </div>

            {/* Quick Prompt Presets */}
            <div className="flex flex-wrap gap-1.5">
              {[
                'Verify numbers & L/C terms visible on screen',
                'Audit finance receivable balances & overdue orders',
                'Check monthly HR payroll readiness',
                'Summarize what to do next for Redbird ops'
              ].map((preset) => (
                <button
                  key={preset}
                  onClick={() => runAgentAnalysis(preset)}
                  className="px-2.5 py-1 rounded-lg bg-[#071426]/80 hover:bg-[#142A50] text-[10px] text-slate-300 border border-white/10 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Output Feed */}
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {feed.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs bg-[#071426]/40 rounded-xl border border-white/5">
                Start screen sharing or run a prompt to see real-time AI observations and executable workflow shortcuts.
              </div>
            ) : (
              feed.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-[#071426]/90 border border-white/10 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[11px] font-bold text-[#E4A0A5]">You: {item.prompt}</span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">{item.timestamp}</span>
                  </div>

                  {item.thumbnailUrl && (
                    <img
                      src={item.thumbnailUrl}
                      alt="Captured Screen Frame"
                      className="w-36 h-20 object-cover rounded-lg border border-white/15"
                    />
                  )}

                  {item.error ? (
                    <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/30 text-red-200 text-xs">
                      {item.error}
                    </div>
                  ) : item.response ? (
                    <div className="space-y-2 text-xs">
                      <p className="text-[#12A9C9] font-medium">
                        <strong className="uppercase text-[10px] tracking-wider block text-slate-400">Screen Observation</strong>
                        {item.response.observation}
                      </p>
                      <p className="text-slate-200 leading-relaxed whitespace-pre-line">
                        {item.response.answer}
                      </p>

                      {item.response.recommendedTab && item.response.recommendedTab !== 'none' && (
                        <div className="pt-2 flex flex-wrap gap-2">
                          <button
                            onClick={() => onNavigateTab(item.response!.recommendedTab!)}
                            className="px-3 py-1.5 rounded-lg bg-[#12A9C9] hover:bg-[#16b8da] text-[#071426] font-bold text-[11px]"
                          >
                            {item.response.recommendedActionLabel || `Open ${item.response.recommendedTab.toUpperCase()} Module`} ↗
                          </button>
                          <button
                            onClick={() => speakText(`${item.response?.observation} ${item.response?.answer}`)}
                            className="px-3 py-1.5 rounded-lg bg-[#102647] text-slate-300 font-bold text-[11px] border border-white/10"
                          >
                            Replay Audio
                          </button>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default LiveAIAgent;
