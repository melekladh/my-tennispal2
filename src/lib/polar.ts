import { auth } from './firebase';

export type PolarPlanTier = 'monthly' | 'annual';

export interface PolarPublicConfig {
  configured: boolean;
  environment: 'sandbox' | 'production';
  plans: {
    monthly: {
      available: boolean;
      priceLabel: string;
    };
    annual: {
      available: boolean;
      priceLabel: string;
    };
  };
}

export interface PolarSubscriptionStatus {
  configured: boolean;
  isPro: boolean;
  status: 'free' | 'active' | 'trialing' | 'past_due' | 'canceled';
  planInterval: 'month' | 'year' | 'week' | 'day' | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasCustomerRecord: boolean;
}

export interface PolarCheckoutResult {
  checkoutUrl: string;
  checkoutId: string;
}

export interface PolarVerifyResult {
  verified: boolean;
  checkoutStatus: string;
  subscription: PolarSubscriptionStatus;
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google first.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchPolarConfig(): Promise<PolarPublicConfig> {
  const res = await fetch('/api/polar/config');
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to load Polar configuration.');
  }
  return data as PolarPublicConfig;
}

export async function fetchSubscriptionStatus(): Promise<PolarSubscriptionStatus> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/polar/subscription', { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to load subscription status.');
  }
  return data as PolarSubscriptionStatus;
}

export async function createPolarCheckout(plan: PolarPlanTier): Promise<PolarCheckoutResult> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/polar/checkout', {
    method: 'POST',
    headers,
    body: JSON.stringify({ plan }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to start Polar checkout.');
  }
  return data as PolarCheckoutResult;
}

export async function verifyPolarCheckout(checkoutId: string): Promise<PolarVerifyResult> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/polar/checkout-verify', {
    method: 'POST',
    headers,
    body: JSON.stringify({ checkoutId }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to verify checkout.');
  }
  return data as PolarVerifyResult;
}

export async function createPolarPortalSession(): Promise<{ portalUrl: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/polar/portal', {
    method: 'POST',
    headers,
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to open Polar billing portal.');
  }
  return data as { portalUrl: string };
}
