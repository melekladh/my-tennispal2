import { ArrowRight } from "lucide-react";
import { FEATURES_LIST } from "../../data/landingData";

interface FeaturesSectionProps {
  onLaunchApp: () => void;
}

export function FeaturesSection({ onLaunchApp }: FeaturesSectionProps) {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl mb-12 sm:mb-14">
          <p className="text-sm font-medium text-slate-500 mb-2">
            Platform Capabilities
          </p>
          <h2
            id="features-heading"
            className="font-sans font-bold text-3xl sm:text-4xl text-[#0B1B36] tracking-tight text-balance"
          >
            Your game. Understood like never before.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES_LIST.map((feature) => (
            <article
              key={feature.id}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 sm:p-8 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-medium tracking-wide">
                  <span className="font-mono text-slate-400 tabular-nums">
                    {feature.index}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-[#3D5A00] font-semibold">
                    {feature.availabilityLabel}
                  </span>
                </div>

                <h3 className="font-sans font-semibold text-xl sm:text-2xl text-[#0B1B36] mt-4">
                  {feature.title}
                </h3>

                <p className="text-slate-600 text-base leading-relaxed mt-3">
                  {feature.description}
                </p>
              </div>

              <div className="mt-7 pt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onLaunchApp}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1B36] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B1B36] rounded-sm"
                >
                  <span className="border-b-2 border-[#A5EB00] pb-0.5">
                    {feature.actionLabel}
                  </span>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
