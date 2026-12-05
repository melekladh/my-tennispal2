import React from 'react';
import { AlertTriangle, CheckCircle2, Download, MinusCircle } from 'lucide-react';
import type { MetricBenchmarkStatus, StrokeSession } from '../types/tennis';
import { buildPoseCsv } from '../lib/poseEngine';

interface MetricsTableProps {
  session: StrokeSession;
}

const StatusDisplay: React.FC<{ status: MetricBenchmarkStatus['status'] }> = ({ status }) => {
  if (status === 'In Range') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>In Range</span>
      </span>
    );
  }
  if (status === 'Needs Focus') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Needs Focus</span>
      </span>
    );
  }
  if (status === 'Outside Target') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Outside Target</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Single Frame</span>
    </span>
  );
};

export const MetricsTable: React.FC<MetricsTableProps> = ({ session }) => {
  const handleDownloadCsv = () => {
    const csv = buildPoseCsv(session.title, session.frames);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = session.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${slug}-pose-metrics.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Quantitative Biomechanics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Measured landmarks compared against tour reference targets
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
              <th className="py-2.5 px-5">Metric</th>
              <th className="py-2.5 px-3 text-right">Measured</th>
              <th className="py-2.5 px-3 text-right">Pro Target</th>
              <th className="py-2.5 px-5 text-right">Evaluation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {session.summary.benchmarks.map((row) => (
              <tr key={row.key} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-5">
                  <div className="font-medium text-slate-900">{row.label}</div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {row.deltaText}
                  </div>
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                  {row.measured !== null ? `${row.measured}${row.unit}` : '—'}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                  {row.proRangeLabel}
                </td>
                <td className="py-3 px-5 text-right">
                  <div className="flex justify-end">
                    <StatusDisplay status={row.status} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
