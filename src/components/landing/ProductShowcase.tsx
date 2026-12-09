import { useState } from "react";
import { SHOWCASE_SESSIONS, type CourtMarker } from "../../data/landingData";

export function ProductShowcase() {
  const [activeId, setActiveId] = useState<(typeof SHOWCASE_SESSIONS)[number]["id"]>("singles");
  const [selectedMarker, setSelectedMarker] = useState<CourtMarker | null>(null);

  const activeSession =
    SHOWCASE_SESSIONS.find((session) => session.id === activeId) ??
    SHOWCASE_SESSIONS[0];

  const handleTabChange = (id: (typeof SHOWCASE_SESSIONS)[number]["id"]) => {
    setActiveId(id);
    setSelectedMarker(null);
  };

  // Build SVG polyline points for the session progression curve
  const trendPolyline = activeSession.trendPoints
    .map((pt, index) => {
      const x = 16 + (index * 208) / (activeSession.trendPoints.length - 1);
      const y = 70 - ((pt.value - 50) / 45) * 54;
      return `${x},${Math.max(8, Math.min(68, y))}`;
    })
    .join(" ");

  return (
    <section
      id="showcase"
      aria-labelledby="showcase-heading"
      className="bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Section Header + Interactive Match Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-slate-500 mb-2">
              Product Showcase
            </p>
            <h2
              id="showcase-heading"
              className="font-sans font-bold text-3xl sm:text-4xl text-[#0B1B36] tracking-tight text-balance"
            >
              See every rally, serve, and coaching cue clearly.
            </h2>
          </div>

          {/* Interactive Tablist */}
          <div
            role="tablist"
            aria-label="Sample tennis analysis views"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F5F7FA] border border-slate-200 self-start lg:self-auto"
          >
            {SHOWCASE_SESSIONS.map((session) => {
              const isSelected = session.id === activeSession.id;
              return (
                <button
                  key={session.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => handleTabChange(session.id)}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1B36] ${
                    isSelected
                      ? "bg-[#0B1B36] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#0B1B36]"
                  }`}
                >
                  {session.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Unified Sports-Tech Dashboard Frame */}
        <div className="rounded-2xl bg-[#0B1B36] text-white border border-[#193058] overflow-hidden shadow-lg">
          {/* App Top Frame Bar */}
          <div className="px-6 py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#08152B]">
            <div className="flex items-center gap-3">
              <span className="font-display font-semibold text-sm text-white">
                {activeSession.sessionTitle}
              </span>
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
                /
              </span>
              <span className="text-xs text-slate-400">
                {activeSession.sessionMeta}
              </span>
            </div>
            <span className="font-mono text-xs text-[#A5EB00] whitespace-nowrap shrink-0">
              Interactive Preview
            </span>
          </div>

          {/* Main Dashboard Grid — hairline separated without card-in-card nesting */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            {/* Left Column: Court Placement Map */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-semibold text-base text-white">
                    Court Placement &amp; Contact Zones
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    Target View
                  </span>
                </div>

                {/* Precision SVG Tennis Court */}
                <div className="rounded-xl bg-[#0E2244] border border-white/10 p-4 flex flex-col items-center">
                  <svg
                    viewBox="0 0 260 320"
                    className="w-full max-w-[260px] h-auto"
                    role="img"
                    aria-label={`Tennis court shot placement diagram for ${activeSession.tabLabel}`}
                  >
                    {/* Court Surface */}
                    <rect
                      x="18"
                      y="16"
                      width="224"
                      height="288"
                      fill="#122B55"
                      stroke="#FFFFFF"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                    />
                    {/* Singles Sidelines */}
                    <line
                      x1="44"
                      y1="16"
                      x2="44"
                      y2="304"
                      stroke="#FFFFFF"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="216"
                      y1="16"
                      x2="216"
                      y2="304"
                      stroke="#FFFFFF"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                    {/* Service Lines */}
                    <line
                      x1="44"
                      y1="96"
                      x2="216"
                      y2="96"
                      stroke="#FFFFFF"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="44"
                      y1="224"
                      x2="216"
                      y2="224"
                      stroke="#FFFFFF"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                    {/* Center Service Line */}
                    <line
                      x1="130"
                      y1="96"
                      x2="130"
                      y2="224"
                      stroke="#FFFFFF"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                    {/* Center Marks */}
                    <line
                      x1="130"
                      y1="16"
                      x2="130"
                      y2="24"
                      stroke="#FFFFFF"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="130"
                      y1="296"
                      x2="130"
                      y2="304"
                      stroke="#FFFFFF"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                    />
                    {/* Net Line */}
                    <line
                      x1="10"
                      y1="160"
                      x2="250"
                      y2="160"
                      stroke="#A5EB00"
                      strokeOpacity="0.7"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />

                    {/* Shot Markers */}
                    {activeSession.courtMarkers.map((marker, idx) => {
                      const fill =
                        marker.type === "winner"
                          ? "#A5EB00"
                          : marker.type === "deep"
                          ? "#FFFFFF"
                          : "#F59E0B";
                      const isActive = selectedMarker?.label === marker.label;

                      return (
                        <g
                          key={`${activeSession.id}-${idx}`}
                          className="cursor-pointer"
                          onClick={() => setSelectedMarker(marker)}
                          onMouseEnter={() => setSelectedMarker(marker)}
                        >
                          <circle
                            cx={marker.x}
                            cy={marker.y}
                            r={isActive ? 11 : 8}
                            fill={fill}
                            fillOpacity="0.22"
                          />
                          <circle
                            cx={marker.x}
                            cy={marker.y}
                            r={isActive ? 5.5 : 4.5}
                            fill={fill}
                            stroke="#0B1B36"
                            strokeWidth="1.5"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Marker inspection bar + Accessible Legend */}
                  <div className="w-full mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-medium">
                      {selectedMarker
                        ? `Selected: ${selectedMarker.label}`
                        : "Select a shot marker to inspect"}
                    </span>
                    <div className="flex items-center gap-3 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#A5EB00]" />
                        Target Hit
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-white" />
                        Deep Ball
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                        Miss
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Metrics, Consistency Bars, Trend & AI Coaching Feedback */}
            <div className="lg:col-span-7 flex flex-col divide-y divide-white/10">
              {/* 4-Column Tabular Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
                {activeSession.metrics.map((metric) => (
                  <div key={metric.label} className="p-5">
                    <p className="text-xs text-slate-300">{metric.label}</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1.5">
                      {metric.value}
                    </p>
                    <p
                      className={`text-xs mt-1 tabular-nums ${
                        metric.positive ? "text-[#A5EB00]" : "text-amber-300"
                      }`}
                    >
                      {metric.delta}
                    </p>
                  </div>
                ))}
              </div>

              {/* Stroke Consistency Bars + Trend Curve */}
              <div className="p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-7">
                <div className="md:col-span-7 space-y-4">
                  <h4 className="font-display font-semibold text-sm text-white">
                    Stroke &amp; Pattern Breakdown
                  </h4>
                  <div className="space-y-3.5">
                    {activeSession.strokeBars.map((bar) => (
                      <div key={bar.label}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-slate-200">
                            {bar.label}
                          </span>
                          <span className="font-mono text-[#A5EB00] tabular-nums">
                            {bar.score}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#A5EB00] transition-all duration-300"
                            style={{ width: `${bar.score}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {bar.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clean Consistency Progression Sparkline */}
                <div className="md:col-span-5 flex flex-col justify-between border-t md:border-t-0 md:border-l border-white/10 pt-5 md:pt-0 md:pl-6">
                  <div>
                    <h4 className="font-display font-semibold text-sm text-white">
                      Session Consistency Index
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Progression across session blocks
                    </p>
                  </div>

                  <div className="my-4">
                    <svg
                      viewBox="0 0 240 80"
                      className="w-full h-24 overflow-visible"
                      role="img"
                      aria-label="Session consistency trend line"
                    >
                      <line
                        x1="16"
                        y1="68"
                        x2="224"
                        y2="68"
                        stroke="#FFFFFF"
                        strokeOpacity="0.15"
                        strokeWidth="1"
                      />
                      <line
                        x1="16"
                        y1="38"
                        x2="224"
                        y2="38"
                        stroke="#FFFFFF"
                        strokeOpacity="0.1"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                      <polyline
                        fill="none"
                        stroke="#A5EB00"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={trendPolyline}
                      />
                      {activeSession.trendPoints.map((pt, index) => {
                        const x =
                          16 +
                          (index * 208) /
                            (activeSession.trendPoints.length - 1);
                        const y = Math.max(
                          8,
                          Math.min(68, 70 - ((pt.value - 50) / 45) * 54)
                        );
                        return (
                          <g key={pt.label}>
                            <circle
                              cx={x}
                              cy={y}
                              r="3.5"
                              fill="#0B1B36"
                              stroke="#A5EB00"
                              strokeWidth="2"
                            />
                            <text
                              x={x}
                              y="79"
                              textAnchor="middle"
                              className="fill-slate-400 text-[9px] font-mono"
                            >
                              {pt.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              </div>

              {/* AI-Generated Coaching Feedback Panel */}
              <div className="p-6 sm:p-7 bg-[#08152B]/70">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h4 className="font-display font-semibold text-base text-white">
                    AI Coaching Feedback
                  </h4>
                  <span className="font-mono text-xs text-[#A5EB00]">
                    Actionable Focus
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-[#A5EB00] mb-1">
                      Performance Insight
                    </p>
                    <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">
                      {activeSession.aiFeedback.observation}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#A5EB00] mb-1">
                      Key Adjustment
                    </p>
                    <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">
                      {activeSession.aiFeedback.adjustment}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#A5EB00] mb-1">
                      Next Practice Block
                    </p>
                    <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">
                      {activeSession.aiFeedback.nextDrill}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
