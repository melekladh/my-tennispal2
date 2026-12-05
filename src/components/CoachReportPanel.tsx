import React, { useState } from 'react';
import { ArrowRight, MessageSquare, Send, Target } from 'lucide-react';
import type { CoachChatMessage, StrokeSession } from '../types/tennis';

interface CoachReportPanelProps {
  session: StrokeSession;
  playerGoal: string;
  onChangePlayerGoal: (val: string) => void;
  onGenerateReport: () => Promise<void>;
  isGenerating: boolean;
  reportError: string | null;
  chatMessages: CoachChatMessage[];
  onSendChat: (text: string) => Promise<void>;
  isChatLoading: boolean;
  chatError: string | null;
  onNavigateDrills: () => void;
}

const STARTER_PROMPTS = [
  'How do I feel this priority cue during live rally speed?',
  'Give me a 10-minute solo court progression for this fix.',
];

export const CoachReportPanel: React.FC<CoachReportPanelProps> = ({
  session,
  playerGoal,
  onChangePlayerGoal,
  onGenerateReport,
  isGenerating,
  reportError,
  chatMessages,
  onSendChat,
  isChatLoading,
  chatError,
  onNavigateDrills,
}) => {
  const [draft, setDraft] = useState('');

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isChatLoading) return;
    setDraft('');
    await onSendChat(trimmed);
  };

  const report = session.report;

  return (
    <div className="space-y-6">
      {/* AI Coaching Report Container */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              AI Coach Diagnostic
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Isolates one priority correction cue from your pose data and keyframe
            </p>
          </div>

          <button
            type="button"
            onClick={onGenerateReport}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
          >
            <Target className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isGenerating ? 'Analyzing Mechanics...' : report ? 'Refresh Report' : 'Generate Coach Report'}</span>
          </button>
        </div>

        {/* Optional Player Goal Input */}
        <div>
          <label
            htmlFor="player-goal-input"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Session Focus Goal (optional)
          </label>
          <input
            id="player-goal-input"
            type="text"
            value={playerGoal}
            onChange={(e) => onChangePlayerGoal(e.target.value)}
            placeholder="e.g., Deeper heavy topspin or cleaner contact under pace"
            className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
          />
        </div>

        {reportError && (
          <div
            role="alert"
            className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {reportError}
          </div>
        )}

        {isGenerating && !report && (
          <div className="space-y-3 py-2" aria-busy="true">
            <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
            <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
          </div>
        )}

        {!isGenerating && !report && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
            Your 33-point pose telemetry is ready. Click{' '}
            <span className="font-semibold text-slate-900">Generate Coach Report</span> to
            receive one priority on-court cue, kinetic-chain rationale, and targeted drills.
          </div>
        )}

        {report && (
          <div className="space-y-5">
            {/* Single Priority Correction Cue */}
            <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2">
              <div className="text-xs font-medium text-blue-800">
                Priority Correction Cue
              </div>
              <p className="font-display text-lg font-semibold text-slate-900 leading-snug">
                “{report.priorityCue}”
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {report.cueRationale}
              </p>
            </div>

            {/* Coach Headline */}
            <div>
              <h3 className="text-xs font-medium text-slate-500">Executive Summary</h3>
              <p className="text-sm font-medium text-slate-900 mt-1 leading-relaxed">
                {report.headline}
              </p>
            </div>

            {/* Biomechanical Breakdown */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <h3 className="text-xs font-medium text-slate-500">
                Biomechanical Breakdown
              </h3>
              <div className="divide-y divide-slate-100">
                {report.biomechanicalObservations.map((obs, idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="text-sm font-semibold text-slate-900">{obs.area}</div>
                    <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                      {obs.finding}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Kinetic impact: {obs.impact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Drills */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium text-slate-500">
                  Prescribed Court Drills
                </h3>
                <button
                  type="button"
                  onClick={onNavigateDrills}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
                >
                  <span>Open Full Drill Library</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-3">
                {report.recommendedDrills.map((drill, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {drill.title}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        {drill.durationOrReps} · {drill.targetArea}
                      </span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 leading-relaxed pt-1">
                      {drill.steps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 text-xs text-slate-500 leading-relaxed">
              {report.proBenchmarkNotes}
            </div>
          </div>
        )}
      </section>

      {/* Interactive Coach Q&A */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-slate-600" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Ask the Coach
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isChatLoading}
              onClick={() => onSendChat(q)}
              className="text-left text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-3 py-1.5 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {chatMessages.length > 0 && (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-lg text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white ml-8'
                    : 'bg-slate-50 text-slate-800 border border-slate-200 mr-4'
                }`}
              >
                <div className="text-xs font-medium opacity-70 mb-1">
                  {msg.role === 'user' ? 'You' : 'myTennisPal Coach'}
                </div>
                <div className="whitespace-pre-line text-xs sm:text-sm">{msg.content}</div>
              </div>
            ))}
          </div>
        )}

        {chatError && (
          <div
            role="alert"
            className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {chatError}
          </div>
        )}

        <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about grip, footwork, contact height, or drills..."
            aria-label="Ask your AI tennis coach a question"
            className="flex-1 px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={isChatLoading || !draft.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isChatLoading ? 'Sending' : 'Send'}</span>
          </button>
        </form>
      </section>
    </div>
  );
};
