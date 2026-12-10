import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CreditCard, ExternalLink, LogOut, RefreshCw } from 'lucide-react';
import type { PolarPlanTier, PolarPublicConfig, PolarSubscriptionStatus } from '../lib/polar';

interface PaywallScreenProps {
  polarConfig: PolarPublicConfig | null;
  subscriptionStatus: PolarSubscriptionStatus | null;
  onStartCheckout: (plan: PolarPlanTier) => Promise<{ checkoutUrl: string; checkoutId: string }>;
  onRefreshSubscription: () => Promise<PolarSubscriptionStatus | null>;
  onClose?: () => void;
  onSignOut?: () => void;
  onGoHome?: () => void;
  closeLabel?: string;
  showBrandHeader?: boolean;
}

export const PaywallScreen: React.FC<PaywallScreenProps> = ({
  polarConfig,
  subscriptionStatus,
  onStartCheckout,
  onRefreshSubscription,
  onClose,
  onSignOut,
  onGoHome,
  closeLabel = 'Back',
  showBrandHeader = false,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PolarPlanTier>('annual');
  const [pendingCheckoutUrl, setPendingCheckoutUrl] = useState<string | null>(null);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  const handlePurchaseClick = async () => {
    setBillingError(null);
    setIsStartingCheckout(true);
    try {
      const result = await onStartCheckout(selectedPlan);
      // In a normal browser window (e.g., mytennispal.tech), navigate straight to Polar Checkout.
      // Inside an embedded iframe preview (where Polar blocks framing), show the direct tab link.
      let isInIframe = false;
      try {
        isInIframe = window.self !== window.top;
      } catch {
        isInIframe = true;
      }

      if (!isInIframe) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setPendingCheckoutUrl(result.checkoutUrl);
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : 'Unable to start checkout right now.',
      );
    } finally {
      setIsStartingCheckout(false);
    }
  };

  const handleVerifyStatus = async () => {
    setBillingError(null);
    setIsCheckingStatus(true);
    try {
      const updated = await onRefreshSubscription();
      if (updated?.isPro) {
        onClose?.();
      } else {
        setBillingError(
          'Subscription is not active yet. Complete payment in checkout and tap Check Payment Status again.',
        );
      }
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : 'Unable to verify subscription status.',
      );
    } finally {
      setIsCheckingStatus(false);
    }
  };

  return (
    <div className={showBrandHeader ? 'min-h-screen bg-white sm:bg-slate-50 text-slate-950 flex flex-col' : 'flex-1 flex flex-col justify-between gap-6'}>
      {showBrandHeader && (
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-100">
          <div className="max-w-[560px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {onGoHome ? (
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
            ) : (
              <span className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap">
                <span className="w-6 h-6 rounded-[6px] overflow-hidden shrink-0 inline-flex items-center justify-center">
                  <img
                    src="/assets/aistudio/mytennispal_8c011675.png"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover scale-[1.08]"
                  />
                </span>
                <span>mytennispal</span>
              </span>
            )}
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{closeLabel}</span>
              </button>
            ) : onSignOut ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : null}
          </div>
        </header>
      )}

      <div
        className={
          showBrandHeader
            ? 'flex-1 flex flex-col justify-between max-w-[520px] w-full mx-auto px-5 pt-6 pb-8 gap-6'
            : 'flex-1 flex flex-col justify-between gap-6'
        }
      >
        <div className="space-y-5 pt-2">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
              Unlock mytennispal Pro
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              Unlimited 33-point stroke diagnostics, AI priority cues, and Before &amp; Retest
              progress tracking.
            </p>
          </div>

          {subscriptionStatus?.isPro ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
                <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>mytennispal Pro Active</span>
              </div>
              <p className="text-xs text-emerald-800">
                Your Pro membership is active and verified.
              </p>
            </div>
          ) : (
            <>
              {/* Plan Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan('annual');
                    setPendingCheckoutUrl(null);
                  }}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors space-y-1.5 ${
                    selectedPlan === 'annual'
                      ? 'bg-slate-950 border-slate-950 text-white'
                      : 'bg-white border-slate-200 text-slate-950 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Annual Pro</span>
                    <span
                      className={`text-[11px] font-mono tabular-nums font-semibold ${
                        selectedPlan === 'annual' ? 'text-lime-400' : 'text-blue-700'
                      }`}
                    >
                      Save 58%
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-2xl font-bold">
                    {polarConfig?.plans.annual.priceLabel ?? '$59.99/yr'}
                  </div>
                  <div
                    className={`text-xs font-mono tabular-nums ${
                      selectedPlan === 'annual' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    $4.99 / month billed yearly
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan('monthly');
                    setPendingCheckoutUrl(null);
                  }}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors space-y-1.5 ${
                    selectedPlan === 'monthly'
                      ? 'bg-slate-950 border-slate-950 text-white'
                      : 'bg-white border-slate-200 text-slate-950 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Monthly Pro</span>
                    <span
                      className={`text-[11px] font-medium ${
                        selectedPlan === 'monthly' ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      Flexible
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-2xl font-bold">
                    {polarConfig?.plans.monthly.priceLabel ?? '$11.99/mo'}
                  </div>
                  <div
                    className={`text-xs ${
                      selectedPlan === 'monthly' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Cancel anytime in 1 click
                  </div>
                </button>
              </div>

              {/* Included Benefits */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-2.5">
                {[
                  'Unlimited video uploads & 33-point kinematic tracking',
                  'Personalized AI Priority Cue & shadow-swing drill plans',
                  'Side-by-side Before vs Retest angle progression',
                ].map((benefit) => (
                  <div key={benefit} className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="w-4 h-4 rounded-full bg-slate-950 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-2.5 h-2.5" aria-hidden="true" />
                    </span>
                    <span>{benefit}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {pendingCheckoutUrl && !subscriptionStatus?.isPro && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-3">
              <div className="text-xs font-semibold text-blue-950">Checkout Ready</div>
              <p className="text-xs text-blue-800 leading-relaxed">
                Open checkout in a new tab to finish payment, then return here to verify your
                membership.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={pendingCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-full transition-colors"
                >
                  <span>Open Checkout</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  disabled={isCheckingStatus}
                  onClick={handleVerifyStatus}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-full transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isCheckingStatus ? 'Checking...' : 'Check Payment Status'}</span>
                </button>
              </div>
            </div>
          )}

          {billingError && (
            <div
              role="alert"
              className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-2xl"
            >
              {billingError}
            </div>
          )}
        </div>

        <div className="space-y-3 pt-2">
          {subscriptionStatus?.isPro ? (
            onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : null
          ) : (
            <>
              <button
                type="button"
                disabled={isStartingCheckout}
                onClick={handlePurchaseClick}
                className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isStartingCheckout
                    ? 'Opening Checkout...'
                    : `Start ${selectedPlan === 'annual' ? 'Annual' : 'Monthly'}`}
                </span>
              </button>

              <button
                type="button"
                disabled={isCheckingStatus}
                onClick={handleVerifyStatus}
                className="w-full py-2.5 text-xs font-medium text-slate-500 hover:text-slate-950 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isCheckingStatus ? 'Checking membership...' : 'Already paid? Check Payment Status'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
