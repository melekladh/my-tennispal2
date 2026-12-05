import React from 'react';
import { Activity, Clock, Dumbbell, GitCompareArrows, Upload, User } from 'lucide-react';
import type { NavTab } from './TopBar';

interface BottomNavProps {
  activeTab: NavTab;
  isProfileActive: boolean;
  onSelectTab: (tab: NavTab) => void;
  onSelectProfile: () => void;
  onTriggerUpload: () => void;
}

const TAB_ITEMS: Array<{
  id: NavTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'analyze', label: 'Analyze', Icon: Activity },
  { id: 'compare', label: 'Compare', Icon: GitCompareArrows },
  { id: 'drills', label: 'Drills', Icon: Dumbbell },
  { id: 'history', label: 'History', Icon: Clock },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  isProfileActive,
  onSelectTab,
  onSelectProfile,
  onTriggerUpload,
}) => {
  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-[740px] mx-auto px-2 h-14 grid grid-cols-6 items-center">
        {TAB_ITEMS.map(({ id, label, Icon }) => {
          const isActive = !isProfileActive && activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-8 h-0.5 bg-blue-700 rounded-full"
                />
              )}
              <Icon className="w-[18px] h-[18px]" aria-hidden={true} />
              <span className={`text-[11px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onTriggerUpload}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-blue-700 hover:text-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Upload className="w-[18px] h-[18px]" aria-hidden={true} />
          <span className="text-[11px] leading-none font-semibold">Upload</span>
        </button>

        <button
          type="button"
          onClick={onSelectProfile}
          aria-current={isProfileActive ? 'page' : undefined}
          className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            isProfileActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          {isProfileActive && (
            <span
              aria-hidden="true"
              className="absolute top-0 w-8 h-0.5 bg-blue-700 rounded-full"
            />
          )}
          <User className="w-[18px] h-[18px]" aria-hidden={true} />
          <span className={`text-[11px] leading-none ${isProfileActive ? 'font-semibold' : 'font-medium'}`}>
            Profile
          </span>
        </button>
      </div>
    </nav>
  );
};
