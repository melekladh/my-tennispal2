import posthog from 'posthog-js';

let initialized = false;

export function initAnalytics(): void {
  if (initialized) return;
  const key = import.meta.env.VITE_POSTHOG_KEY;
  if (!key || typeof key !== 'string' || key.startsWith('MY_')) {
    return;
  }

  const host = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
  posthog.init(key, {
    api_host: host,
    person_profiles: 'identified_only',
    capture_pageview: true,
    capture_pageleave: true,
  });
  initialized = true;
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean | undefined>,
): void {
  if (!initialized) return;
  posthog.capture(eventName, properties);
}
