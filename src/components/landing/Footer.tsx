import type { ModalType } from "./InfoModal";

interface FooterProps {
  onOpenModal: (type: Exclude<ModalType, null>) => void;
  onLaunchApp: () => void;
}

export function Footer({ onOpenModal, onLaunchApp }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-200 py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-slate-200">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 text-[#0B1B36] font-sans font-bold text-xl tracking-tight"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="24" height="24" rx="5" fill="#0B1B36" />
                <path
                  d="M5 7.5H19M5 16.5H19M12 7.5V16.5"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeOpacity="0.4"
                />
                <circle cx="15.5" cy="12" r="3" fill="#A5EB00" />
              </svg>
              <span className="font-sans font-bold text-lg sm:text-xl tracking-tight text-[#0B1B36]">
                MyTennisPal
              </span>
            </a>
            <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
              Your personal AI tennis coach. Understand your performance,
              discover areas to improve, and take your game to the next level.
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div>
              <h3 className="font-sans font-semibold text-[#0B1B36] mb-3.5">
                Platform
              </h3>
              <ul className="space-y-2.5 text-slate-600">
                <li>
                  <a
                    href="#showcase"
                    className="hover:text-[#0B1B36] transition-colors"
                  >
                    Product
                  </a>
                </li>
                <li>
                  <a
                    href="#features"
                    className="hover:text-[#0B1B36] transition-colors"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onLaunchApp}
                    className="hover:text-[#0B1B36] transition-colors cursor-pointer"
                  >
                    Launch App
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans font-semibold text-[#0B1B36] mb-3.5">
                Company
              </h3>
              <ul className="space-y-2.5 text-slate-600">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal("about")}
                    className="hover:text-[#0B1B36] transition-colors cursor-pointer"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal("contact")}
                    className="hover:text-[#0B1B36] transition-colors cursor-pointer"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans font-semibold text-[#0B1B36] mb-3.5">
                Legal
              </h3>
              <ul className="space-y-2.5 text-slate-600">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal("privacy")}
                    className="hover:text-[#0B1B36] transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal("terms")}
                    className="hover:text-[#0B1B36] transition-colors cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Social Links */}
        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-slate-500">
          <p>© {currentYear} MyTennisPal. All rights reserved.</p>

          <div className="flex items-center gap-5" aria-label="Social media">
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MyTennisPal on X"
              className="text-slate-500 hover:text-[#0B1B36] transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MyTennisPal on Instagram"
              className="text-slate-500 hover:text-[#0B1B36] transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MyTennisPal on LinkedIn"
              className="text-slate-500 hover:text-[#0B1B36] transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect width="4" height="12" x="2" y="9" />
                <circle cx="4" cy="4" r="2" />
              </svg>
            </a>

            <a
              href="https://youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MyTennisPal on YouTube"
              className="text-slate-500 hover:text-[#0B1B36] transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                <path d="m10 15 5-3-5-3v6Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
