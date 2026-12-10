import { ArrowRight, Play } from "lucide-react";
import { useState } from "react";

interface HeroProps {
  onLaunchApp: () => void;
}

export function Hero({ onLaunchApp }: HeroProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#0B1B36] text-white pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24"
    >
      {/* Subtle radial glow & geometric court lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 72% 45%, rgba(28, 63, 122, 0.55) 0%, rgba(11, 27, 54, 0.96) 58%, #0B1B36 100%)",
        }}
      />

      <svg
        aria-hidden="true"
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
      >
        <line
          x1="780"
          y1="0"
          x2="1320"
          y2="720"
          stroke="#FFFFFF"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1="600"
          y1="380"
          x2="1440"
          y2="240"
          stroke="#FFFFFF"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
      </svg>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-8">
          {/* Left Column: Plus Jakarta Sans Headline + Copy + CTAs */}
          <div className="lg:col-span-6 space-y-6 z-10">
            <p className="text-sm font-medium text-[#A5EB00] tracking-wide">
              MyTennisPal · Your Personal AI Tennis Coach
            </p>

            <h1 className="font-sans font-extrabold text-[clamp(2.5rem,5vw,4rem)] leading-[1.06] tracking-tight text-white text-balance">
              <span className="block">Play Smarter.</span>
              <span className="block text-[#A5EB00] mt-1">
                Improve Faster.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-md">
              Your personal AI tennis coach. Understand your performance,
              discover areas to improve, and take your tennis game to the next
              level.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onLaunchApp}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-[#0B1B36] bg-[#A5EB00] hover:bg-[#96D600] rounded-full transition-all duration-150 whitespace-nowrap shrink-0 shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5EB00]"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm sm:text-base font-medium text-white border border-[#A5EB00]/75 hover:border-[#A5EB00] hover:bg-[#A5EB00]/10 rounded-full transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5EB00]"
              >
                <span className="w-6 h-6 rounded-full border border-[#A5EB00] flex items-center justify-center text-[#A5EB00] shrink-0">
                  <Play
                    className="w-2.5 h-2.5 fill-current ml-0.5"
                    aria-hidden="true"
                  />
                </span>
                <span>Discover How It Works</span>
              </a>
            </div>
          </div>

          {/* Right Column: User-Provided Ons Jabeur Portrait + Telemetry Callouts */}
          <div className="lg:col-span-6 relative flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-[430px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 bg-[#0E2244] shadow-2xl">
              {!imgError ? (
                <img
                  src="/assets/aistudio/IMG_7161_8ea646bf.JPG"
                  alt="Ons Jabeur leaping to strike an overhead tennis shot on a blue hard court"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-[#13294E] flex items-center justify-center text-slate-300 text-sm p-6 text-center">
                  On-Court Performance Analysis
                </div>
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0B1B36]/90 via-[#0B1B36]/45 to-transparent"
              />

              <svg
                aria-hidden="true"
                viewBox="0 0 430 573"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <path
                  d="M 145 100 Q 208 92 256 118"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.75"
                  strokeWidth="2"
                  strokeDasharray="2 7"
                  strokeLinecap="round"
                />
                <circle cx="256" cy="118" r="3.5" fill="#A5EB00" />
              </svg>

              <div className="absolute top-[10%] left-[4%] rounded-2xl bg-white/[0.04] backdrop-blur-[5px] border border-white/30 px-4 py-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white/85">
                  Sweet Spot
                </p>
                <p className="font-sans text-2xl sm:text-[26px] font-semibold text-white tabular-nums leading-none mt-1.5">
                  92<span className="text-xs sm:text-sm font-medium text-white/90 ml-0.5">%</span>
                </p>
              </div>

              <div className="absolute top-[46%] left-[4%] rounded-2xl bg-white/[0.04] backdrop-blur-[5px] border border-white/30 px-4 py-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white/85">
                  Swing Consistency
                </p>
                <p className="font-sans text-2xl sm:text-[26px] font-semibold text-white tabular-nums leading-none mt-1.5">
                  88<span className="text-xs sm:text-sm font-medium text-[#A5EB00] ml-0.5">%</span>
                </p>
              </div>

              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/[0.04] backdrop-blur-[5px] border border-white/30 px-4 py-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold tracking-wide uppercase text-[#A5EB00]">
                    AI Coaching Cue
                  </span>
                  <span className="font-mono text-xs text-white/85 tabular-nums">
                    Peak Reach +14 cm
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-white/95 leading-snug mt-1">
                  Full upward extension at contact maximizes net clearance and downward court angle.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
