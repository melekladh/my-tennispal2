import React, { useState } from 'react';
import { CreditCard, ExternalLink, LogOut, Pencil, RefreshCw } from 'lucide-react';
import type { PlayerProfile } from '../types/tennis';
import type { PolarPlanTier, PolarPublicConfig, PolarSubscriptionStatus } from '../lib/polar';

interface ProfileViewProps {
  profile: PlayerProfile;
  userEmail: string | null;
  sessionCount: number;
  polarConfig: PolarPublicConfig | null;
  subscriptionStatus: PolarSubscriptionStatus | null;
  onStartCheckout: (plan: PolarPlanTier) => Promise<{ checkoutUrl: string; checkoutId: string }>;
  onOpenPortal: () => Promise<{ portalUrl: string }>;
  onRefreshSubscription: () => Promise<PolarSubscriptionStatus | null>;
  onEditProfile: () => void;
  onSignOut: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  userEmail,
  sessionCount,
  polarConfig,
  subscriptionStatus,
  onStartCheckout,
  onOpenPortal,
  onRefreshSubscription,
  onEditProfile,
  onSignOut,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PolarPlanTier>('annual');
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [portalUrl, setPortalUrl] = useState<string | null>(null);
  const [isLoadingCheckout, setIsLoadingCheckout] = useState(false);
  const [isLoadingPortal, setIsLoadingPortal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [billingMessage, setBillingMessage] = useState<string | null>(null);

  const isPro = Boolean(subscriptionStatus?.isPro);

  const handleCreateCheckout = async () => {
    setBillingMessage(null);
    setPortalUrl(null);
    setIsLoadingCheckout(true);
    try {
      const res = await onStartCheckout(selectedPlan);
      let isInIframe = false;
      try {
        isInIframe = window.self !== window.top;
      } catch {
        isInIframe = true;
      }
      if (!isInIframe) {
        window.location.assign(res.checkoutUrl);
        return;
      }
      setCheckoutUrl(res.checkoutUrl);
    } catch (err) {
      setBillingMessage(err instanceof Error ? err.message : 'Unable to create checkout.');
    } finally {
      setIsLoadingCheckout(false);
    }
  };

  const handleCreatePortal = async () => {
    setBillingMessage(null);
    setIsLoadingPortal(true);
    try {
      const res = await onOpenPortal();
      let isInIframe = false;
      try {
        isInIframe = window.self !== window.top;
      } catch {
        isInIframe = true;
      }
      if (!isInIframe) {
        window.location.assign(res.portalUrl);
        return;
      }
      setPortalUrl(res.portalUrl);
    } catch (err) {
      setBillingMessage(err instanceof Error ? err.message : 'Unable to load billing portal.');
    } finally {
      setIsLoadingPortal(false);
    }
  };

  const handleRefresh = async () => {
    setBillingMessage(null);
    setIsRefreshing(true);
    try {
      await onRefreshSubscription();
    } catch (err) {
      setBillingMessage(err instanceof Error ? err.message : 'Unable to refresh subscription.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const sections: Array<{
    title: string;
    items: Array<{ label: string; value: string }>;
  }> = [
    {
      title: 'About You & Court',
      items: [
        { label: 'Name', value: profile.name || 'Player' },
        { label: 'Age', value: profile.age || 'Not set' },
        { label: 'Gender', value: profile.gender },
        { label: 'Primary Court', value: `${profile.courtSurface} Court` },
        { label: 'Discovered Via', value: profile.referralSource },
      ],
    },
    {
      title: 'Tennis Experience & Level',
      items: [
        { label: 'Playing Duration', value: profile.playingDuration },
        { label: 'Current Level', value: profile.skillLevel },
        { label: 'Play Frequency', value: profile.playFrequency },
        { label: 'Competitions', value: profile.competitionLevel },
      ],
    },
    {
      title: 'Goals & Playing Style',
      items: [
        { label: 'Primary Goal', value: profile.mainGoal },
        { label: 'Main Focus', value: profile.improveFocus },
        { label: 'Target Achievement', value: profile.targetAchievement },
        {
          label: 'Dominant Hand',
          value: profile.dominantHand === 'right' ? 'Right-handed' : 'Left-handed',
        },
        { label: 'Backhand Technique', value: profile.backhandStyle },
        { label: 'Playing Style', value: profile.playingStyle },
        { label: 'Biggest Weakness', value: profile.biggestWeakness },
      ],
    },
    {
      title: 'Training Schedule & Equipment',
      items: [
        { label: 'Training Days / Week', value: profile.trainingDaysPerWeek },
        { label: 'Session Duration', value: profile.sessionDuration },
        { label: 'Practice Venue', value: profile.practiceLocation },
        {
          label: 'Injuries / Limitations',
          value: profile.injuryOtherNote
            ? `${profile.injuries.join(', ')} (${profile.injuryOtherNote})`
            : profile.injuries.join(', '),
        },
        { label: 'Equipment Access', value: profile.equipment.join(', ') },
      ],
    },
  ];

  const renewalLabel = subscriptionStatus?.currentPeriodEnd
    ? new Date(subscriptionStatus.currentPeriodEnd).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {profile.name ? `${profile.name}'s Player Profile` : 'Player Profile'}
          </h1>
          <div className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-2">
            {userEmail && <span>{userEmail}</span>}
            {userEmail && <span aria-hidden="true">·</span>}
            <span>{profile.skillLevel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {sessionCount} {sessionCount === 1 ? 'analyzed clip' : 'analyzed clips'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Answers</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Membership & Polar.sh Billing Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-slate-700" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Membership &amp; Billing
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {isPro ? (
                <>
                  Active plan:{' '}
                  <span className="font-semibold text-slate-900">
                    mytennispal Pro ({subscriptionStatus?.planInterval === 'year' ? 'Annual' : 'Monthly'})
                  </span>
                  {renewalLabel && (
                    <span className="font-mono tabular-nums text-slate-500">
                      {' '}
                      · {subscriptionStatus?.cancelAtPeriodEnd ? 'Ends' : 'Renews'} {renewalLabel}
                    </span>
                  )}
                </>
              ) : (
                <>
                  Current tier: <span className="font-semibold text-slate-900">Free Basic</span> ·
                  Upgrade via Polar for unlimited video uploads and Before &amp; Retest comparisons.
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isRefreshing ? 'Checking...' : 'Refresh Status'}</span>
          </button>
        </div>

        {isPro || subscriptionStatus?.hasCustomerRecord ? (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!isPro && (
              <>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {(['annual', 'monthly'] as PolarPlanTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => {
                        setSelectedPlan(tier);
                        setCheckoutUrl(null);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        selectedPlan === tier
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tier === 'annual'
                        ? `Annual (${polarConfig?.plans.annual.priceLabel ?? '$59.99/yr'})`
                        : `Monthly (${polarConfig?.plans.monthly.priceLabel ?? '$11.99/mo'})`}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={isLoadingCheckout}
                  onClick={handleCreateCheckout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{isLoadingCheckout ? 'Preparing...' : 'Upgrade to Pro'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              disabled={isLoadingPortal}
              onClick={handleCreatePortal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{isLoadingPortal ? 'Loading Portal...' : 'Manage Billing on Polar'}</span>
            </button>

            {portalUrl && (
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Open Polar Portal</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {(['annual', 'monthly'] as PolarPlanTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    setSelectedPlan(tier);
                    setCheckoutUrl(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedPlan === tier
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier === 'annual'
                    ? `Annual (${polarConfig?.plans.annual.priceLabel ?? '$59.99/yr'})`
                    : `Monthly (${polarConfig?.plans.monthly.priceLabel ?? '$11.99/mo'})`}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={isLoadingCheckout}
              onClick={handleCreateCheckout}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{isLoadingCheckout ? 'Creating Checkout...' : 'Upgrade with Polar'}</span>
            </button>
          </div>
        )}

        {checkoutUrl && !isPro && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-blue-900">
              Checkout ready. Complete payment in Polar, then tap Refresh Status.
            </span>
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <span>Open Polar Checkout</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        {billingMessage && (
          <div
            role="alert"
            className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {billingMessage}
          </div>
        )}
      </section>

      {/* Profile Sections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((section) => (
          <section
            key={section.title}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
              {section.title}
            </h2>
            <dl className="space-y-2.5">
              {section.items.map((item) => (
                <div key={item.label} className="flex items-start justify-between gap-4 text-xs sm:text-sm">
                  <dt className="text-slate-500 shrink-0">{item.label}</dt>
                  <dd className="text-slate-900 font-medium text-right capitalize">{item.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
};

