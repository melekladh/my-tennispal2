import { ArrowRight } from "lucide-react";
import { useState } from "react";

interface FinalCTAProps {
  onLaunchApp: () => void;
}

export function FinalCTA({ onLaunchApp }: FinalCTAProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden bg-[#0B1B36] text-white py-20 sm:py-28"
    >
      {!imgError && (
        <img
          src="/src/assets/images/tennis_court_geometry_1796827410399.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-25"
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0B1B36] via-[#0B1B36]/92 to-[#0B1B36]/80"
      />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#A5EB00] tracking-wide mb-3">
            MyTennisPal
          </p>

          <h2
            id="final-cta-heading"
            className="font-sans font-extrabold text-3xl sm:text-5xl text-white tracking-tight leading-[1.08] text-balance"
          >
            Your next level{" "}
            <span className="text-[#A5EB00]">starts on the court.</span>
          </h2>

          <p className="text-base sm:text-xl text-slate-200 leading-relaxed mt-4">
            Make every match an opportunity to improve.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onLaunchApp}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm sm:text-base font-semibold text-[#0B1B36] bg-[#A5EB00] hover:bg-[#96D600] rounded-full transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5EB00]"
            >
              <span>Start Improving</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <a
              href="#showcase"
              className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-medium text-white border border-white/25 hover:border-[#A5EB00] hover:text-[#A5EB00] rounded-full transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Explore Product Showcase
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
