import { ArrowRight, CheckCircle2, Mail, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

export type ModalType = "about" | "contact" | "privacy" | "terms" | null;

interface InfoModalProps {
  modalType: ModalType;
  onClose: () => void;
  onLaunchApp: () => void;
}

const CONTACT_EMAIL = "business@mytennispal.tech";

export function InfoModal({
  modalType,
  onClose,
  onLaunchApp,
}: InfoModalProps) {
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setFormError(null);
    setSubmitted(false);
  }, [modalType]);

  useEffect(() => {
    if (!modalType) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalType, onClose]);

  if (!modalType) return null;

  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    "MyTennisPal Inquiry",
  )}&body=${encodeURIComponent(message.trim())}`;

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setFormError("Please enter a brief message (at least 5 characters).");
      return;
    }
    setFormError(null);
    setSubmitted(true);
    window.location.href = mailtoHref;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1B36]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 text-[#0B1B36]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#0B1B36] hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {modalType === "about" && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500">About</p>
            <h2
              id="modal-title"
              className="font-sans font-bold text-2xl text-[#0B1B36]"
            >
              Built for players who want clarity on court.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              MyTennisPal is an AI-powered tennis coaching platform built to
              help players understand their stroke mechanics, uncover repeatable
              weaknesses, and act on clear, personalized coaching guidance.
            </p>
            <div className="pt-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLaunchApp();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1B36] bg-[#A5EB00] hover:bg-[#96D600] rounded-full transition-colors cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {modalType === "contact" && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500">Contact</p>
            <h2
              id="modal-title"
              className="font-sans font-bold text-2xl text-[#0B1B36]"
            >
              Get in touch with MyTennisPal
            </h2>
            <p className="text-sm text-slate-600">
              Write your message below to email us at{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-[#0B1B36] underline"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </p>

            {submitted ? (
              <div className="rounded-xl bg-[#F5F7FA] border border-slate-200 p-4 flex items-start gap-3">
                <CheckCircle2
                  className="w-5 h-5 text-[#3D5A00] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm space-y-2">
                  <p className="font-semibold text-[#0B1B36]">
                    Email draft opened
                  </p>
                  <p className="text-slate-600">
                    If your email app didn&apos;t open automatically, click{" "}
                    <a
                      href={mailtoHref}
                      className="underline font-medium text-[#0B1B36]"
                    >
                      here to email {CONTACT_EMAIL}
                    </a>
                    .
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-3 pt-1">
                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message here..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1B36] focus:outline-none focus:border-[#0B1B36]"
                    required
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-red-600">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1B36] hover:bg-[#13294E] rounded-lg transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Send Email</span>
                </button>
              </form>
            )}
          </div>
        )}

        {modalType === "privacy" && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500">Legal</p>
            <h2
              id="modal-title"
              className="font-sans font-bold text-2xl text-[#0B1B36]"
            >
              Privacy Policy
            </h2>
            <div className="space-y-3 text-sm text-slate-600 leading-relaxed max-h-[55vh] overflow-y-auto pr-1">
              <p>
                MyTennisPal respects player privacy. Video pose tracking runs
                directly in your browser, and session metrics or coaching
                reports are stored securely for your signed-in account.
              </p>
              <p>
                You can delete any saved stroke session from your History tab at
                any time.
              </p>
            </div>
          </div>
        )}

        {modalType === "terms" && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500">Legal</p>
            <h2
              id="modal-title"
              className="font-sans font-bold text-2xl text-[#0B1B36]"
            >
              Terms of Service
            </h2>
            <div className="space-y-3 text-sm text-slate-600 leading-relaxed max-h-[55vh] overflow-y-auto pr-1">
              <p>
                MyTennisPal provides AI-assisted tennis performance insights and
                coaching recommendations intended for athletic training and
                informational purposes.
              </p>
              <p>
                Always warm up properly and practice within your physical
                comfort level when applying new swing adjustments on court.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
