import { CORE_PROMISE_POINTS } from "../../data/landingData";

export function CorePromise() {
  return (
    <section
      aria-labelledby="core-promise-heading"
      className="bg-[#F5F7FA] border-y border-slate-200/80 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <h2
            id="core-promise-heading"
            className="font-sans font-bold text-2xl sm:text-3xl text-[#0B1B36] tracking-tight text-balance"
          >
            Everything you need to become a better tennis player.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-slate-200">
          {CORE_PROMISE_POINTS.map((item, idx) => (
            <div
              key={item.index}
              className={`${
                idx === 0
                  ? "md:pr-8"
                  : idx === 1
                  ? "md:px-8"
                  : "md:pl-8"
              }`}
            >
              <span className="font-mono text-xs font-semibold text-[#4D7000] tabular-nums">
                {item.index}
              </span>
              <h3 className="font-display font-semibold text-lg sm:text-xl text-[#0B1B36] mt-2">
                {item.statement}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-2">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
