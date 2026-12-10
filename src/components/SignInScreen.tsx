import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface SignInScreenProps {
  onSignInGoogle: () => Promise<unknown>;
  onNavigateOnboarding: () => void;
  onGoHome: () => void;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onSignInGoogle,
  onNavigateOnboarding,
  onGoHome,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await onSignInGoogle();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow the Google popup and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white sm:bg-slate-50 text-slate-950 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-100">
        <div className="max-w-[560px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap cursor-pointer"
          >
            <span className="w-6 h-6 rounded-[6px] overflow-hidden shrink-0 inline-flex items-center justify-center">
              <img
                src="/assets/aistudio/mytennispal_8c011675.png"
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover scale-[1.08]"
              />
            </span>
            <span>mytennispal</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-center max-w-[460px] w-full mx-auto px-5 py-10">
        <div className="bg-white sm:border sm:border-slate-200 sm:rounded-3xl sm:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              Welcome back
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              Sign in to access your stroke biomechanics studio, saved swing sessions, and Pro
              membership.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-2xl"
            >
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleSignIn}
              className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isSubmitting ? 'Signing in...' : 'Continue with Google'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={onNavigateOnboarding}
              className="w-full py-2.5 text-xs font-medium text-slate-500 hover:text-slate-950 transition-colors cursor-pointer"
            >
              New to MyTennisPal?{' '}
              <span className="font-semibold text-slate-900">Get started</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
