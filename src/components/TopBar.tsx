import React from 'react';
import { Upload } from 'lucide-react';

export type NavTab = 'analyze' | 'compare' | 'drills' | 'history';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onTriggerUpload: () => void;
  isPro?: boolean;
  onOpenUpgrade?: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'analyze', label: 'Analyze' },
  { id: 'compare', label: 'Compare' },
  { id: 'drills', label: 'Drills' },
  { id: 'history', label: 'History' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onTriggerUpload,
  isPro = false,
  onOpenUpgrade,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('analyze')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <span className="w-7 h-7 rounded-[7px] overflow-hidden shrink-0 inline-flex items-center justify-center">
            <img
              src="/assets/aistudio/mytennispal_8c011675.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover scale-[1.08]"
            />
          </span>
          <span>mytennispal</span>
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav className="hidden sm:flex items-center gap-6 sm:gap-8 overflow-x-auto" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                  isActive
                    ? 'text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Upgrade & Primary CTA */}
        <div className="shrink-0 flex items-center gap-2.5">
          {!isPro && onOpenUpgrade && (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="inline-flex items-center px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Upgrade Pro
            </button>
          )}
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload Clip</span>
          </button>
        </div>
      </div>
    </header>
  );
};
