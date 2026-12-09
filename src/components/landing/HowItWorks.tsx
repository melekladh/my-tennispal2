import { HOW_IT_WORKS_STEPS } from "../../data/landingData";

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="bg-[#F5F7FA] border-y border-slate-200/80 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl mb-14">
          <p className="text-sm font-medium text-slate-500 mb-2">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="font-sans font-bold text-3xl sm:text-4xl text-[#0B1B36] tracking-tight text-balance"
          >
            From court session to clear next step in three stages.
          </h2>
        </div>

        {/* Horizontal 3-column on desktop, vertical stack on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 relative">
          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <div key={step.stepNumber} className="relative flex flex-col">
              {/* Step header with subtle horizontal baseline connector on desktop */}
              <div className="flex items-center gap-4 mb-5">
                <div className="w-11 h-11 rounded-lg bg-[#0B1B36] text-[#A5EB00] font-mono font-semibold text-sm flex items-center justify-center tabular-nums shrink-0">
                  {step.stepNumber}
                </div>
                {index < HOW_IT_WORKS_STEPS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden md:block h-px flex-1 bg-slate-300"
                  />
                )}
              </div>

              <h3 className="font-sans font-bold text-xl sm:text-2xl text-[#0B1B36] tracking-tight">
                {step.stepNumber} — {step.title}
              </h3>

              <p className="font-medium text-base text-[#0B1B36] mt-2">
                {step.subtitle}
              </p>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-2.5">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
