import { Menu, X } from "lucide-react";
import { useState } from "react";

interface NavbarProps {
  onOpenAbout: () => void;
  onLaunchApp: () => void;
  onSignIn: () => void;
  isSignedIn?: boolean;
}

export function Navbar({
  onOpenAbout,
  onLaunchApp,
  onSignIn,
  isSignedIn = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0B1B36]/95 backdrop-blur-md border-b border-white/10">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-white font-sans font-bold text-lg sm:text-xl tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A5EB00] rounded-sm"
        >
          <span className="w-7 h-7 rounded-[7px] overflow-hidden shrink-0 inline-flex items-center justify-center">
            <img
              src="/assets/aistudio/mytennispal_8c011675.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover scale-[1.08]"
            />
          </span>
          <span>MyTennisPal</span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <a
            href="#features"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#A5EB00]"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#A5EB00]"
          >
            How It Works
          </a>
          <a
            href="#showcase"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#A5EB00]"
          >
            Showcase
          </a>
          <button
            type="button"
            onClick={onOpenAbout}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#A5EB00] cursor-pointer"
          >
            About
          </button>
        </nav>

        {/* Zone 3: Sign In + Primary Outlined Action */}
        <div className="flex items-center gap-4 shrink-0">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center text-sm font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={onLaunchApp}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-sm font-semibold text-[#A5EB00] border border-[#A5EB00] hover:bg-[#A5EB00] hover:text-[#0B1B36] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5EB00]"
          >
            {isSignedIn ? "Open App" : "Get Started"}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0B1B36] px-5 py-4 space-y-2">
          <a
            href="#features"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            How It Works
          </a>
          <a
            href="#showcase"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Showcase
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAbout();
            }}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            About
          </button>
          {!isSignedIn && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignIn();
              }}
              className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
            >
              Sign In
            </button>
          )}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLaunchApp();
              }}
              className="flex items-center justify-center w-full px-5 py-3 text-sm font-semibold text-[#0B1B36] bg-[#A5EB00] hover:bg-[#96D600] rounded-full transition-colors cursor-pointer"
            >
              {isSignedIn ? "Open App" : "Get Started"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
