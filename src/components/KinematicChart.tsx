import React, { useState } from 'react';
import type { FramePoseMetrics } from '../types/tennis';

interface KinematicChartProps {
  frames: FramePoseMetrics[];
  activeFrameIdx: number;
  peakFrameIdx: number;
  onSelectFrame: (idx: number) => void;
}

type MetricSeries = 'kneeBendDeg' | 'elbowExtensionDeg' | 'wristSpeedNorm';

const SERIES_META: Record<
  MetricSeries,
  { label: string; unit: string; strokeColor: string }
> = {
  kneeBendDeg: { label: 'Knee Bend', unit: '°', strokeColor: '#0284C7' },
  elbowExtensionDeg: { label: 'Elbow Angle', unit: '°', strokeColor: '#65A30D' },
  wristSpeedNorm: { label: 'Wrist Speed', unit: ' t/s', strokeColor: '#1D4ED8' },
};

export const KinematicChart: React.FC<KinematicChartProps> = ({
  frames,
  activeFrameIdx,
  peakFrameIdx,
  onSelectFrame,
}) => {
  const [series, setSeries] = useState<MetricSeries>('kneeBendDeg');

  if (frames.length <= 1) {
    return null;
  }

  const width = 640;
  const height = 160;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const values = frames.map((f) => f[series]);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const minVal = series === 'wristSpeedNorm' ? 0 : Math.max(0, Math.floor(rawMin / 10) * 10 - 10);
  const maxVal =
    series === 'wristSpeedNorm'
      ? Math.max(2, Math.ceil(rawMax + 1))
      : Math.min(185, Math.ceil(rawMax / 10) * 10 + 10);
  const span = Math.max(1, maxVal - minVal);

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, frames.length - 1)) * plotW;
  const getY = (val: number) =>
    padT + plotH - ((val - minVal) / span) * plotH;

  const polylinePoints = frames
    .map((f, idx) => `${getX(idx).toFixed(1)},${getY(f[series]).toFixed(1)}`)
    .join(' ');

  const meta = SERIES_META[series];
  const activeX = getX(activeFrameIdx);
  const activeY = getY(frames[activeFrameIdx]?.[series] ?? minVal);
  const peakX = getX(peakFrameIdx);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Frame-by-Frame Kinematics
          </h3>
          <p className="text-xs text-slate-500">
            Click any point along the timeline to inspect that exact video frame
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {(Object.keys(SERIES_META) as MetricSeries[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSeries(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                series === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {SERIES_META[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label={`${meta.label} across ${frames.length} frames`}
        >
          {/* Horizontal grid lines */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padT + plotH * ratio;
            const val = Math.round(maxVal - span * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Peak contact vertical marker */}
          <line
            x1={peakX}
            y1={padT}
            x2={peakX}
            y2={padT + plotH}
            stroke="#CBD5E1"
            strokeWidth={1.5}
          />
          <text
            x={Math.min(width - 44, peakX + 4)}
            y={padT + 10}
            className="fill-slate-500 text-[10px] font-medium"
          >
            Peak
          </text>

          {/* Series line */}
          <polyline
            fill="none"
            stroke={meta.strokeColor}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePoints}
          />

          {/* Interactive frame hit targets */}
          {frames.map((f, idx) => {
            const cx = getX(idx);
            const cy = getY(f[series]);
            return (
              <circle
                key={f.frameIndex}
                cx={cx}
                cy={cy}
                r={idx === activeFrameIdx ? 5 : 8}
                fill={idx === activeFrameIdx ? meta.strokeColor : 'transparent'}
                stroke={idx === activeFrameIdx ? '#FFFFFF' : 'transparent'}
                strokeWidth={2}
                className="cursor-pointer"
                onClick={() => onSelectFrame(idx)}
              />
            );
          })}

          {/* Active Frame Crosshair */}
          <line
            x1={activeX}
            y1={padT}
            x2={activeX}
            y2={padT + plotH}
            stroke={meta.strokeColor}
            strokeOpacity={0.35}
            strokeWidth={1.5}
          />
          <circle
            cx={activeX}
            cy={activeY}
            r={4.5}
            fill={meta.strokeColor}
            stroke="#FFFFFF"
            strokeWidth={2}
            className="pointer-events-none"
          />

          {/* X-axis endpoints */}
          <text x={padL} y={height - 6} className="fill-slate-400 text-[10px] font-mono">
            0.0s
          </text>
          <text
            x={width - padR}
            y={height - 6}
            textAnchor="end"
            className="fill-slate-400 text-[10px] font-mono"
          >
            {((frames[frames.length - 1]?.timestampMs ?? 0) / 1000).toFixed(2)}s
          </text>
        </svg>
      </div>
    </div>
  );
};
