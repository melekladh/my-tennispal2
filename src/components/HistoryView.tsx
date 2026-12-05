import React, { useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import type { StrokeSession } from '../types/tennis';
import { buildPoseCsv } from '../lib/poseEngine';

interface HistoryViewProps {
  sessions: StrokeSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onNavigateAnalyze: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onNavigateAnalyze,
}) => {
  const [query, setQuery] = useState('');
  const [strokeFilter, setStrokeFilter] = useState<'all' | 'forehand' | 'backhand' | 'serve' | 'volley'>('all');

  const filtered = sessions.filter((s) => {
    const matchesStroke = strokeFilter === 'all' || s.strokeType === strokeFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.strokeType.toLowerCase().includes(q) ||
      (s.report?.priorityCue?.toLowerCase().includes(q) ?? false);
    return matchesStroke && matchesQuery;
  });

  const handleExportCsv = (session: StrokeSession) => {
    const csv = buildPoseCsv(session.title, session.frames);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${session.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Session Log</h1>
          <p className="text-sm text-slate-600 mt-1">
            Review past stroke analyses, reload telemetry, or export pose CSV files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions or cues..."
              aria-label="Search analyzed sessions"
              className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['all', 'forehand', 'backhand', 'serve', 'volley'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setStrokeFilter(type)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                  strokeFilter === type
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">No matching sessions</p>
          <p className="text-xs text-slate-500">
            Analyze a court clip or adjust your search filter to see recorded telemetry.
          </p>
          <button
            type="button"
            onClick={onNavigateAnalyze}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            Go to Analyze Studio
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Session</th>
                  <th className="py-3 px-3">Stroke</th>
                  <th className="py-3 px-3 text-right">Knee</th>
                  <th className="py-3 px-3 text-right">Elbow</th>
                  <th className="py-3 px-3 text-right">Turn</th>
                  <th className="py-3 px-4">Priority Cue</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((s) => {
                  const isCurrent = s.id === activeSessionId;
                  return (
                    <tr
                      key={s.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isCurrent ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSession(s.id);
                            onNavigateAnalyze();
                          }}
                          className="text-left group"
                        >
                          <div className="font-medium text-slate-900 group-hover:text-blue-700">
                            {s.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {s.phase === 'before' ? 'Baseline' : 'Retest'} ·{' '}
                            {s.frames.length} {s.frames.length === 1 ? 'frame' : 'frames'}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 capitalize text-xs text-slate-700 whitespace-nowrap">
                        {s.strokeType}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                        {s.summary.minKneeBendDeg}°
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                        {s.summary.contactElbowDeg}°
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                        {s.summary.maxShoulderTurnDeg}°
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 max-w-xs truncate">
                        {s.report?.priorityCue ?? 'Pending AI report'}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleExportCsv(s)}
                            aria-label={`Export CSV for ${s.title}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(s.id)}
                            aria-label={`Delete ${s.title}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
