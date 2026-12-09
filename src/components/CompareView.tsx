import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Target } from 'lucide-react';
import type { RetestComparisonReport, StrokeSession } from '../types/tennis';
import { trackEvent } from '../lib/analytics';
import { getAuthHeaders } from '../lib/polar';

interface CompareViewProps {
  sessions: StrokeSession[];
  onLoadSamplePair: () => Promise<void>;
  isLoadingSamplePair: boolean;
}

export const CompareView: React.FC<CompareViewProps> = ({
  sessions,
  onLoadSamplePair,
  isLoadingSamplePair,
}) => {
  const defaultBefore =
    sessions.find((s) => s.phase === 'before')?.id ?? sessions[0]?.id ?? '';
  const defaultAfter =
    sessions.find((s) => s.phase === 'retest' && s.id !== defaultBefore)?.id ??
    sessions.find((s) => s.id !== defaultBefore)?.id ??
    '';

  const [beforeId, setBeforeId] = useState<string>(defaultBefore);
  const [afterId, setAfterId] = useState<string>(defaultAfter);
  const [comparison, setComparison] = useState<RetestComparisonReport | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  useEffect(() => {
    if (!beforeId && defaultBefore) setBeforeId(defaultBefore);
    if (!afterId && defaultAfter) setAfterId(defaultAfter);
  }, [beforeId, afterId, defaultBefore, defaultAfter]);

  const beforeSession = sessions.find((s) => s.id === beforeId) ?? sessions[0];
  const afterSession =
    sessions.find((s) => s.id === afterId) ??
    sessions.find((s) => s.id !== beforeSession?.id);

  const handleEvaluateRetest = async () => {
    if (!beforeSession || !afterSession) return;
    setIsEvaluating(true);
    setEvalError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/coach/compare', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({ beforeSession, afterSession }),
      });
      const rawText = await res.text();
      let data: RetestComparisonReport & { error?: string } = {} as RetestComparisonReport & {
        error?: string;
      };
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Comparison server error (${res.status}). Please retry.`);
      }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate retest.');
      }
      setComparison(data);
      trackEvent('retest_evaluated', {
        beforeStroke: beforeSession.strokeType,
        afterStroke: afterSession.strokeType,
        status: data.cueRetentionStatus,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setEvalError('Retest evaluation timed out. Please try again.');
      } else {
        setEvalError(err instanceof Error ? err.message : 'Unable to evaluate retest.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsEvaluating(false);
    }
  };

  if (sessions.length < 2) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-2xl mx-auto my-8 space-y-4">
        <ArrowLeftRight className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold text-slate-900">
          Before &amp; After Retest Workbench
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Analyze at least two stroke sessions (a baseline Before clip and a Retest clip) to
          measure biomechanical deltas and verify cue retention.
        </p>
        <button
          type="button"
          onClick={onLoadSamplePair}
          disabled={isLoadingSamplePair}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap"
        >
          <span>
            {isLoadingSamplePair
              ? 'Loading Forehand Pair...'
              : 'Load Forehand Before & Retest Pair'}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Before vs. After Retest Comparison
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify whether your priority correction cue translated into measurable joint-angle gains.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="before-select" className="block text-xs font-medium text-slate-600 mb-1">
              Session A (Before)
            </label>
            <select
              id="before-select"
              value={beforeSession?.id ?? ''}
              onChange={(e) => {
                setBeforeId(e.target.value);
                setComparison(null);
              }}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="after-select" className="block text-xs font-medium text-slate-600 mb-1">
              Session B (Retest)
            </label>
            <select
              id="after-select"
              value={afterSession?.id ?? ''}
              onChange={(e) => {
                setAfterId(e.target.value);
                setComparison(null);
              }}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleEvaluateRetest}
            disabled={isEvaluating || !beforeSession || !afterSession}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Target className="w-4 h-4" aria-hidden="true" />
            <span>{isEvaluating ? 'Evaluating...' : 'Evaluate Retest'}</span>
          </button>
        </div>
      </div>

      {/* Side-by-side Annotated Keyframes */}
      {beforeSession && afterSession && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {[
            { label: 'Session A · Before', session: beforeSession },
            { label: 'Session B · Retest', session: afterSession },
          ].map(({ label, session }) => (
            <div
              key={session.id + label}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900">{label}</span>
                <span className="text-slate-600 truncate">
                  {session.title} · {session.strokeType}
                </span>
              </div>
              <div className="bg-slate-950 aspect-[4/3] w-full overflow-hidden">
                <img
                  src={session.keyframeDataUrl || session.mediaUrl}
                  alt={`${label}: ${session.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quantitative Delta Matrix */}
      {beforeSession && afterSession && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Measured Progression Matrix
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Biomechanical Metric</th>
                  <th className="py-2.5 px-4 text-right">Session A (Before)</th>
                  <th className="py-2.5 px-4 text-right">Session B (Retest)</th>
                  <th className="py-2.5 px-4 text-right">Delta</th>
                  <th className="py-2.5 px-5 text-right">Pro Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {beforeSession.summary.benchmarks.map((bRow) => {
                  const aRow = afterSession.summary.benchmarks.find((x) => x.key === bRow.key);
                  const valA = bRow.measured;
                  const valB = aRow?.measured ?? null;
                  const delta =
                    valA !== null && valB !== null ? Number((valB - valA).toFixed(1)) : null;
                  return (
                    <tr key={bRow.key} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5 font-medium text-slate-900">{bRow.label}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {valA !== null ? `${valA}${bRow.unit}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {valB !== null ? `${valB}${bRow.unit}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {delta !== null
                          ? `${delta > 0 ? '+' : ''}${delta}${bRow.unit}`
                          : '—'}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-xs text-slate-500">
                        {bRow.proRangeLabel}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {evalError && (
        <div
          role="alert"
          className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl"
        >
          {evalError}
        </div>
      )}

      {/* AI Retest Evaluation Card */}
      {comparison && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Retest Verdict
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{comparison.cueRetentionStatus}</span>
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{comparison.verdict}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Biggest Measurable Gain</div>
              <p className="text-sm font-medium text-slate-900 leading-relaxed">
                {comparison.biggestGain}
              </p>
            </div>
            <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1.5">
              <div className="text-xs font-medium text-blue-800">Next Priority Cue</div>
              <p className="font-display text-base font-semibold text-slate-900">
                “{comparison.nextPriorityCue}”
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2">
            <h3 className="text-xs font-medium text-slate-500">Metric Commentary</h3>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
              {comparison.metricCommentary.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-medium text-slate-500">15-Minute Next Session Plan</h3>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">
              {comparison.nextSessionPlan}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
