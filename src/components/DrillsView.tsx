import React, { useMemo, useState } from 'react';
import { CURATED_DRILL_LIBRARY } from '../data/samplesAndDrills';
import type { CoachingDrill, StrokeSession } from '../types/tennis';

interface DrillsViewProps {
  activeSession: StrokeSession | null;
}

export const DrillsView: React.FC<DrillsViewProps> = ({ activeSession }) => {
  const [selectedArea, setSelectedArea] = useState<string>('All');

  const allDrills = useMemo(() => {
    const aiDrills: Array<CoachingDrill & { sourceLabel: string }> =
      activeSession?.report?.recommendedDrills.map((d) => ({
        ...d,
        sourceLabel: `Prescribed for ${activeSession.title}`,
      })) ?? [];

    const libraryDrills = CURATED_DRILL_LIBRARY.map((d) => ({
      ...d,
      sourceLabel: 'Core Biomechanics Library',
    }));

    return [...aiDrills, ...libraryDrills];
  }, [activeSession]);

  const areas = useMemo(() => {
    const unique = Array.from(new Set(allDrills.map((d) => d.targetArea)));
    return ['All', ...unique];
  }, [allDrills]);

  const filtered =
    selectedArea === 'All'
      ? allDrills
      : allDrills.filter((d) => d.targetArea === selectedArea);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Targeted Court Drills
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Structured progressions matched to specific biomechanical checkpoints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {areas.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setSelectedArea(area)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedArea === area
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((drill, idx) => (
          <article
            key={`${drill.title}-${idx}`}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="text-xs text-slate-500">
                <span>{drill.sourceLabel}</span>
                <span aria-hidden="true"> · </span>
                <span>{drill.targetArea}</span>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {drill.title}
                </h2>
                <span className="text-xs font-mono tabular-nums text-blue-700 whitespace-nowrap shrink-0">
                  {drill.durationOrReps}
                </span>
              </div>

              <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 leading-relaxed pt-1">
                {drill.steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ol>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
