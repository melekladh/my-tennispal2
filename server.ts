import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createPolar, webhooks, type Environment as PolarEnvironment } from '@polar-sh/sdk/2026-10';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function isTransientServiceError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('overloaded') ||
    raw.includes('500')
  );
}

function isModelFallbackError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return isTransientServiceError(err) || raw.includes('404') || raw.includes('NOT_FOUND');
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>,
) {
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 400 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      return await ai.models.generateContent({
        ...params,
        model: attempt.model,
        config: {
          ...params.config,
          thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
        },
      });
    } catch (err) {
      lastErr = err;
      if (!isModelFallbackError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

function extractReadableMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return String(parsed.error.message);
    if (parsed?.message) return String(parsed.message);
  } catch {
    // Not raw JSON
  }
  return raw;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return {
      status: 500,
      message: 'Gemini API key is missing. Please configure GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  if (isTransientServiceError(err)) {
    return {
      status: 503,
      message: 'The AI coach is temporarily busy due to high demand. Please click send or retry in a few seconds.',
    };
  }
  return {
    status: 500,
    message: extractReadableMessage(raw) || 'Failed to generate coaching analysis.',
  };
}

function formatProfileBlock(p: Record<string, unknown>): string {
  const injuries = Array.isArray(p.injuries) ? p.injuries.join(', ') : 'None';
  const equipment = Array.isArray(p.equipment) ? p.equipment.join(', ') : 'Racket and balls';
  return [
    `Player Profile:`,
    `- Name/Age/Gender: ${p.name || 'Player'}, ${p.age || 'N/A'} yrs, ${p.gender || 'N/A'}`,
    `- Surface & Experience: ${p.courtSurface || 'Hard'} court | Playing ${p.playingDuration || 'N/A'} | Level: ${p.skillLevel || 'N/A'} | Plays: ${p.playFrequency || 'N/A'} | Competition: ${p.competitionLevel || 'Never'}`,
    `- Goals: ${p.mainGoal || 'N/A'} | Focus: ${p.improveFocus || 'N/A'} | Target: ${p.targetAchievement || 'N/A'}`,
    `- Style & Technique: ${p.dominantHand || 'right'}-handed, ${p.backhandStyle || 'two-handed'} backhand, ${p.playingStyle || 'N/A'}, Weakness: ${p.biggestWeakness || 'N/A'}`,
    `- Readiness & Logistics: ${p.trainingDaysPerWeek || 'N/A'} training/wk (${p.sessionDuration || '45 min'}/session) at ${p.practiceLocation || 'court'} | Injuries/Limits: ${injuries}${p.injuryOtherNote ? ` (${p.injuryOtherNote})` : ''} | Equipment: ${equipment}`,
    `Tailor drill equipment, surface bounce notes, and injury-safe progressions strictly to this profile.`,
  ].join('\n');
}

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseProjectId = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as { projectId?: string }).projectId
  : undefined;

const firebaseAdminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : undefined);

interface AuthenticatedUser {
  uid: string;
  email: string | null;
}

interface PolarSubscriptionSnapshot {
  configured: boolean;
  isPro: boolean;
  status: 'free' | 'active' | 'trialing' | 'past_due' | 'canceled';
  planInterval: 'month' | 'year' | 'week' | 'day' | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasCustomerRecord: boolean;
}

// In-memory webhook cache as an immediate hint; Polar API remains source of truth
const webhookSubscriptionCache = new Map<string, Omit<PolarSubscriptionSnapshot, 'configured'>>();
const verifiedProCache = new Map<string, number>();
const VERIFIED_PRO_TTL_MS = 60_000;

function getPolarEnvironment(): PolarEnvironment {
  return process.env.POLAR_SERVER === 'production' ? 'production' : 'sandbox';
}

function getPolarConfigState() {
  const accessToken = (process.env.POLAR_ACCESS_TOKEN ?? '').trim();
  const webhookSecret = (process.env.POLAR_WEBHOOK_SECRET ?? '').trim();
  const monthlyProductId = (process.env.POLAR_PRODUCT_ID_MONTHLY ?? '').trim();
  const annualProductId = (process.env.POLAR_PRODUCT_ID_ANNUAL ?? '').trim();
  const environment = getPolarEnvironment();
  return {
    accessToken,
    webhookSecret,
    monthlyProductId,
    annualProductId,
    environment,
    hasToken: Boolean(accessToken),
    hasPlans: Boolean(monthlyProductId || annualProductId),
    configured: Boolean(accessToken && (monthlyProductId || annualProductId)),
  };
}

function getPolarClient() {
  const cfg = getPolarConfigState();
  if (!cfg.accessToken) {
    throw new Error('POLAR_ACCESS_TOKEN is not configured.');
  }
  return createPolar({
    accessToken: cfg.accessToken,
    environment: cfg.environment,
  });
}

function resolveSafeAppOrigin(req: Request): string {
  const envUrl = (process.env.APP_URL ?? '').trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to request host check
    }
  }
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : req.protocol;
  const host = (req.get('host') ?? `localhost:${PORT}`).replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto}://${host}`;
}

async function requireFirebaseUser(req: Request, res: Response): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication required. Empty Bearer token.' });
    return null;
  }
  try {
    const decoded = await getAuth(firebaseAdminApp).verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : null,
    };
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase authentication token.' });
    return null;
  }
}

function mapPolarStatusError(err: unknown): number | null {
  if (err && typeof err === 'object' && 'statusCode' in err && typeof (err as { statusCode?: unknown }).statusCode === 'number') {
    return (err as { statusCode: number }).statusCode;
  }
  return null;
}

async function getAuthoritativeSubscription(uid: string): Promise<PolarSubscriptionSnapshot> {
  const cfg = getPolarConfigState();
  if (!cfg.hasToken) {
    return {
      configured: false,
      isPro: false,
      status: 'free',
      planInterval: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasCustomerRecord: false,
    };
  }

  try {
    const polar = getPolarClient();
    const state = await polar.customers.getStateExternal(uid);
    const activeSub = state.active_subscriptions[0];
    if (activeSub) {
      const snapshot: PolarSubscriptionSnapshot = {
        configured: cfg.configured,
        isPro: activeSub.status === 'active' || activeSub.status === 'trialing',
        status: activeSub.status,
        planInterval: activeSub.recurring_interval,
        currentPeriodEnd: activeSub.current_period_end,
        cancelAtPeriodEnd: activeSub.cancel_at_period_end,
        hasCustomerRecord: true,
      };
      webhookSubscriptionCache.set(uid, {
        isPro: snapshot.isPro,
        status: snapshot.status,
        planInterval: snapshot.planInterval,
        currentPeriodEnd: snapshot.currentPeriodEnd,
        cancelAtPeriodEnd: snapshot.cancelAtPeriodEnd,
        hasCustomerRecord: true,
      });
      if (snapshot.isPro) {
        verifiedProCache.set(uid, Date.now());
      } else {
        verifiedProCache.delete(uid);
      }
      return snapshot;
    }

    const cached = webhookSubscriptionCache.get(uid);
    if (cached && cached.isPro) {
      return { configured: cfg.configured, ...cached };
    }

    return {
      configured: cfg.configured,
      isPro: false,
      status: 'free',
      planInterval: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasCustomerRecord: true,
    };
  } catch (err) {
    if (mapPolarStatusError(err) === 404) {
      const cached = webhookSubscriptionCache.get(uid);
      if (cached) {
        return { configured: cfg.configured, ...cached };
      }
      return {
        configured: cfg.configured,
        isPro: false,
        status: 'free',
        planInterval: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        hasCustomerRecord: false,
      };
    }
    throw err;
  }
}

async function requireActiveSubscription(
  req: Request,
  res: Response,
): Promise<AuthenticatedUser | null> {
  const user = await requireFirebaseUser(req, res);
  if (!user) return null;

  const cachedVerifiedAt = verifiedProCache.get(user.uid);
  if (cachedVerifiedAt && Date.now() - cachedVerifiedAt < VERIFIED_PRO_TTL_MS) {
    return user;
  }

  const webhookCached = webhookSubscriptionCache.get(user.uid);
  if (webhookCached?.isPro) {
    verifiedProCache.set(user.uid, Date.now());
    return user;
  }

  const cfg = getPolarConfigState();
  if (!cfg.hasToken) {
    res.status(503).json({ error: 'Membership verification is not configured.' });
    return null;
  }

  try {
    const snapshot = await getAuthoritativeSubscription(user.uid);
    if (!snapshot.isPro) {
      res.status(402).json({ error: 'An active paid membership is required to access AI coaching.' });
      return null;
    }
    return user;
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Unable to verify active membership.',
    });
    return null;
  }
}

async function createServer() {
  const app = express();

  // Mount raw body parser ONLY on Polar webhook route BEFORE express.json() so HMAC verification uses untouched bytes
  app.post('/api/polar/webhooks', express.raw({ type: 'application/json' }), async (req, res) => {
    const cfg = getPolarConfigState();
    if (!cfg.webhookSecret) {
      res.status(503).json({ error: 'POLAR_WEBHOOK_SECRET is not configured.' });
      return;
    }

    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') {
        headers[k.toLowerCase()] = v;
      } else if (Array.isArray(v) && v.length > 0) {
        headers[k.toLowerCase()] = v[0];
      }
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? new Uint8Array(req.body)
      : typeof req.body === 'string'
        ? req.body
        : '';

    try {
      const event = await webhooks.validateEvent(rawBody, headers, cfg.webhookSecret);

      if (
        event.type === 'subscription.active' ||
        event.type === 'subscription.created' ||
        event.type === 'subscription.updated' ||
        event.type === 'subscription.canceled' ||
        event.type === 'subscription.revoked' ||
        event.type === 'subscription.uncanceled' ||
        event.type === 'subscription.past_due'
      ) {
        const sub = event.data;
        const externalId = sub.customer?.external_id;
        if (externalId) {
          const isPro = sub.status === 'active' || sub.status === 'trialing';
          const mappedStatus: PolarSubscriptionSnapshot['status'] =
            sub.status === 'active' ||
            sub.status === 'trialing' ||
            sub.status === 'past_due' ||
            sub.status === 'canceled'
              ? sub.status
              : 'free';
          webhookSubscriptionCache.set(externalId, {
            isPro,
            status: mappedStatus,
            planInterval: sub.recurring_interval,
            currentPeriodEnd: sub.current_period_end,
            cancelAtPeriodEnd: sub.cancel_at_period_end,
            hasCustomerRecord: true,
          });
          if (isPro) {
            verifiedProCache.set(externalId, Date.now());
          } else {
            verifiedProCache.delete(externalId);
          }
        }
      } else if (event.type === 'customer.state_changed') {
        const state = event.data;
        const externalId = state.external_id;
        if (externalId) {
          const activeSub = state.active_subscriptions[0];
          webhookSubscriptionCache.set(externalId, {
            isPro: Boolean(activeSub),
            status: activeSub ? activeSub.status : 'free',
            planInterval: activeSub?.recurring_interval ?? null,
            currentPeriodEnd: activeSub?.current_period_end ?? null,
            cancelAtPeriodEnd: activeSub?.cancel_at_period_end ?? false,
            hasCustomerRecord: true,
          });
        }
      } else if (event.type === 'order.paid') {
        const order = event.data;
        const externalId = order.customer?.external_id;
        if (externalId && order.subscription) {
          webhookSubscriptionCache.set(externalId, {
            isPro: order.subscription.status === 'active' || order.subscription.status === 'trialing',
            status:
              order.subscription.status === 'active' || order.subscription.status === 'trialing'
                ? order.subscription.status
                : 'active',
            planInterval: order.subscription.recurring_interval,
            currentPeriodEnd: order.subscription.current_period_end,
            cancelAtPeriodEnd: order.subscription.cancel_at_period_end,
            hasCustomerRecord: true,
          });
        }
      }

      res.status(202).json({ received: true });
    } catch {
      res.status(403).json({ error: 'Invalid Polar webhook signature.' });
    }
  });

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/polar/config', (_req, res) => {
    const cfg = getPolarConfigState();
    res.json({
      configured: cfg.configured,
      environment: cfg.environment,
      plans: {
        monthly: {
          available: Boolean(cfg.hasToken && cfg.monthlyProductId),
          priceLabel: '$11.99/mo',
        },
        annual: {
          available: Boolean(cfg.hasToken && cfg.annualProductId),
          priceLabel: '$59.99/yr',
        },
      },
    });
  });

  app.get('/api/polar/subscription', async (req, res) => {
    const user = await requireFirebaseUser(req, res);
    if (!user) return;
    try {
      const snapshot = await getAuthoritativeSubscription(user.uid);
      res.json(snapshot);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to query Polar subscription status.',
      });
    }
  });

  app.post('/api/polar/checkout', async (req, res) => {
    const user = await requireFirebaseUser(req, res);
    if (!user) return;

    const plan = req.body?.plan;
    if (plan !== 'monthly' && plan !== 'annual') {
      res.status(400).json({ error: 'Invalid plan selected. Choose monthly or annual.' });
      return;
    }

    const cfg = getPolarConfigState();
    if (!cfg.hasToken) {
      res.status(503).json({
        error:
          'Polar payments are not configured yet. Add POLAR_ACCESS_TOKEN and your Polar Product IDs in Settings > Secrets.',
      });
      return;
    }

    const productId = plan === 'annual' ? cfg.annualProductId : cfg.monthlyProductId;
    if (!productId) {
      res.status(503).json({
        error: `Polar ${plan} product is not configured yet. Add POLAR_PRODUCT_ID_${plan.toUpperCase()} in Settings > Secrets.`,
      });
      return;
    }

    try {
      const polar = getPolarClient();
      const baseOrigin = resolveSafeAppOrigin(req);
      const checkout = await polar.checkouts.create({
        products: [productId],
        external_customer_id: user.uid,
        customer_email: user.email ?? undefined,
        success_url: `${baseOrigin}/?checkout_id={CHECKOUT_ID}`,
        return_url: baseOrigin,
        allow_discount_codes: true,
        metadata: {
          firebase_uid: user.uid,
          plan,
        },
      });

      res.json({
        checkoutUrl: checkout.url,
        checkoutId: checkout.id,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to create Polar checkout session.',
      });
    }
  });

  app.post('/api/polar/checkout-verify', async (req, res) => {
    const user = await requireFirebaseUser(req, res);
    if (!user) return;

    const checkoutId = req.body?.checkoutId;
    if (typeof checkoutId !== 'string' || !/^[a-zA-Z0-9_-]{6,128}$/.test(checkoutId)) {
      res.status(400).json({ error: 'Invalid checkoutId.' });
      return;
    }

    const cfg = getPolarConfigState();
    if (!cfg.hasToken) {
      res.status(503).json({ error: 'POLAR_ACCESS_TOKEN is not configured.' });
      return;
    }

    try {
      const polar = getPolarClient();
      const checkout = await polar.checkouts.get(checkoutId);
      const ownsByUid = checkout.external_customer_id === user.uid;
      const ownsByEmail =
        Boolean(user.email) &&
        Boolean(checkout.customer_email) &&
        checkout.customer_email!.toLowerCase() === user.email!.toLowerCase();

      if (!ownsByUid && !ownsByEmail) {
        res.status(403).json({ error: 'Checkout session does not belong to the signed-in user.' });
        return;
      }

      const verified = checkout.status === 'succeeded' || checkout.status === 'confirmed';
      const subscription = await getAuthoritativeSubscription(user.uid);
      res.json({
        verified,
        checkoutStatus: checkout.status,
        subscription,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to verify Polar checkout.',
      });
    }
  });

  app.post('/api/polar/portal', async (req, res) => {
    const user = await requireFirebaseUser(req, res);
    if (!user) return;

    const cfg = getPolarConfigState();
    if (!cfg.hasToken) {
      res.status(503).json({ error: 'POLAR_ACCESS_TOKEN is not configured.' });
      return;
    }

    try {
      const polar = getPolarClient();
      const baseOrigin = resolveSafeAppOrigin(req);
      const session = await polar.customerSessions.create({
        external_customer_id: user.uid,
        return_url: baseOrigin,
      });
      res.json({ portalUrl: session.customer_portal_url });
    } catch (err) {
      const statusCode = mapPolarStatusError(err);
      if (statusCode === 404) {
        res.status(404).json({
          error: 'No Polar billing profile found yet. Start a Pro subscription first.',
        });
        return;
      }
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to create Polar customer portal session.',
      });
    }
  });

  app.post('/api/coach/analyze', async (req, res) => {
    const user = await requireActiveSubscription(req, res);
    if (!user) return;
    try {
      const {
        strokeType,
        dominantHand,
        phase,
        summary,
        frameCount,
        keyframeDataUrl,
        playerGoal,
        playerProfile,
      } = req.body ?? {};

      if (!strokeType || !summary) {
        res.status(400).json({ error: 'strokeType and summary metrics are required.' });
        return;
      }

      const ai = getGeminiClient();

      const benchmarkLines = Array.isArray(summary.benchmarks)
        ? summary.benchmarks
            .map(
              (b: {
                label: string;
                measured: number | null;
                unit: string;
                proRangeLabel: string;
                status: string;
                deltaText: string;
              }) =>
                `- ${b.label}: ${b.measured !== null ? `${b.measured}${b.unit}` : 'N/A (Single frame)'} | Pro target: ${b.proRangeLabel} | Status: ${b.status} (${b.deltaText})`,
            )
            .join('\n')
        : '';

      const profileLine = playerProfile ? formatProfileBlock(playerProfile) : '';

      const promptText = `Analyze this tennis player's ${strokeType} (${dominantHand || 'right'}-handed, session phase: ${phase || 'before'}).
Frames analyzed: ${frameCount ?? 1} (${summary.isMultiFrame ? 'video sequence' : 'single keyframe'}).
${profileLine}
${playerGoal ? `Player session goal: "${playerGoal}"` : ''}

Measured Pose Biomechanics vs Pro Reference Ranges:
${benchmarkLines}

Additional extracted telemetry:
- Minimum Knee Bend Angle (load): ${summary.minKneeBendDeg}°
- Contact / Keyframe Elbow Extension: ${summary.contactElbowDeg}°
- Shoulder Unit Turn Angle: ${summary.maxShoulderTurnDeg}°
- Hip-Shoulder Separation (X-Factor): ${summary.maxHipShoulderSepDeg}°
- Contact Height Ratio (0% hip to 100% shoulder): ${summary.contactWristHeightPct}%
- Peak Normalized Wrist Speed: ${summary.peakWristSpeedNorm !== null ? `${summary.peakWristSpeedNorm} torso-lengths/s` : 'N/A (single still image)'}

Instructions:
1. Ground every finding strictly in the provided measurements and visual evidence from the frame.
2. Isolate ONE single highest-leverage priority correction cue (short, memorable, physical action cue the player can feel on court). Never give 5 conflicting cues at once.
3. Explain clearly how fixing this single priority cue unlocks downstream power, timing, or consistency in the kinetic chain.
4. Provide 2-3 specific, practical on-court or shadow-swing drills with exact rep counts.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      const parsedImage = parseDataUrl(keyframeDataUrl);
      if (parsedImage) {
        parts.push({ inlineData: parsedImage });
      }
      parts.push({ text: promptText });

      const response = await generateWithRetry(ai, {
        contents: { parts },
        config: {
          systemInstruction:
            'You are an elite ATP/WTA biomechanics tennis coach. You deliver concise, evidence-based stroke diagnostics grounded in quantitative pose measurements and video/image keyframes. Always isolate ONE primary correction cue per session so the player improves rapidly without overthinking.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'One crisp sentence summarizing the stroke mechanics and biggest opportunity.',
              },
              priorityCue: {
                type: Type.STRING,
                description: 'A single, memorable 4-to-9 word on-court physical cue (e.g., "Load the front knee before uncoiling hips").',
              },
              cueRationale: {
                type: Type.STRING,
                description: '2-3 sentences citing the exact measured angles/values and explaining why this single cue fixes the kinetic chain.',
              },
              biomechanicalObservations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    area: { type: Type.STRING },
                    finding: { type: Type.STRING },
                    impact: { type: Type.STRING },
                  },
                  required: ['area', 'finding', 'impact'],
                },
              },
              recommendedDrills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    durationOrReps: { type: Type.STRING },
                    targetArea: { type: Type.STRING },
                    steps: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['title', 'durationOrReps', 'targetArea', 'steps'],
                },
              },
              proBenchmarkNotes: {
                type: Type.STRING,
                description: 'Concise comparison explaining how these numbers stack up against tour-level reference mechanics.',
              },
            },
            required: [
              'headline',
              'priorityCue',
              'cueRationale',
              'biomechanicalObservations',
              'recommendedDrills',
              'proBenchmarkNotes',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/coach/compare', async (req, res) => {
    const user = await requireActiveSubscription(req, res);
    if (!user) return;
    try {
      const { beforeSession, afterSession } = req.body ?? {};
      if (!beforeSession?.summary || !afterSession?.summary) {
        res.status(400).json({ error: 'Both beforeSession and afterSession summaries are required.' });
        return;
      }

      const ai = getGeminiClient();

      const formatMetrics = (label: string, s: typeof beforeSession) => {
        const bLines = (s.summary.benchmarks || [])
          .map(
            (b: { label: string; measured: number | null; unit: string; status: string }) =>
              `  - ${b.label}: ${b.measured !== null ? `${b.measured}${b.unit}` : 'N/A'} (${b.status})`,
          )
          .join('\n');
        return `${label} (${s.strokeType}, ${s.title}):\n${bLines}${
          s.report?.priorityCue ? `\n  - Assigned Priority Cue: "${s.report.priorityCue}"` : ''
        }`;
      };

      const promptText = `Evaluate this tennis player's BEFORE vs AFTER (Retest) stroke progression.

${formatMetrics('SESSION A (BEFORE)', beforeSession)}

${formatMetrics('SESSION B (RETEST / AFTER)', afterSession)}

Compare the exact biomechanical shifts between Session A and Session B. Evaluate whether the player successfully applied the correction, call out the single most impactful measurable gain, and prescribe ONE next priority cue for their next court session.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      const beforeImg = parseDataUrl(beforeSession.rawKeyframeDataUrl);
      const afterImg = parseDataUrl(afterSession.rawKeyframeDataUrl);
      if (beforeImg) parts.push({ inlineData: beforeImg });
      if (afterImg) parts.push({ inlineData: afterImg });
      parts.push({ text: promptText });

      const response = await generateWithRetry(ai, {
        contents: { parts },
        config: {
          systemInstruction:
            'You are an elite biomechanics tennis coach conducting a Before-and-After video retest review. Be objective, cite exact degree and metric deltas, and keep focus on one next step.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                description: '2-sentence objective summary of what changed from Before to Retest.',
              },
              cueRetentionStatus: {
                type: Type.STRING,
                enum: ['Improved', 'Partial Progress', 'Needs Repetition'],
              },
              biggestGain: {
                type: Type.STRING,
                description: 'The single largest positive biomechanical shift with exact numbers.',
              },
              nextPriorityCue: {
                type: Type.STRING,
                description: 'One short, actionable 4-to-9 word cue for the player’s next practice session.',
              },
              metricCommentary: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise bullet points covering Knee Load, Rotation/Separation, and Contact Extension.',
              },
              nextSessionPlan: {
                type: Type.STRING,
                description: 'A practical 15-minute court progression plan based on the retest.',
              },
            },
            required: [
              'verdict',
              'cueRetentionStatus',
              'biggestGain',
              'nextPriorityCue',
              'metricCommentary',
              'nextSessionPlan',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/coach/chat', async (req, res) => {
    const user = await requireActiveSubscription(req, res);
    if (!user) return;
    try {
      const { message, history, sessionContext, playerProfile } = req.body ?? {};
      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'message is required.' });
        return;
      }

      const ai = getGeminiClient();

      const profileBlock = playerProfile ? `${formatProfileBlock(playerProfile)}\n` : '';

      const contextBlock = sessionContext
        ? `${profileBlock}Active Session Telemetry:
- Title: ${sessionContext.title}
- Stroke: ${sessionContext.strokeType} (${sessionContext.dominantHand}-handed, ${sessionContext.phase})
- Min Knee Bend: ${sessionContext.summary?.minKneeBendDeg}°
- Contact Elbow Extension: ${sessionContext.summary?.contactElbowDeg}°
- Shoulder Unit Turn: ${sessionContext.summary?.maxShoulderTurnDeg}°
- Hip-Shoulder Separation: ${sessionContext.summary?.maxHipShoulderSepDeg}°
- Contact Height: ${sessionContext.summary?.contactWristHeightPct}%
- Priority Cue: ${sessionContext.report?.priorityCue || 'Not generated yet'}
- Coach Headline: ${sessionContext.report?.headline || 'None'}`
        : `${profileBlock}No active session selected yet.`;

      const chatHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'Player' : 'Coach'}: ${m.content}`)
            .join('\n')
        : '';

      const prompt = `${contextBlock}

${chatHistory ? `Recent Conversation:\n${chatHistory}\n` : ''}Player Question: ${message}`;

      const response = await generateWithRetry(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are myTennisPal AI Tennis Coach, an encouraging, practical ATP/WTA biomechanics coach. Answer in crisp, plain-text paragraphs or short numbered steps (under 140 words unless asked for a full drill plan). Always tie advice back to the player’s measured angles and priority cue when relevant.',
        },
      });

      res.json({ reply: (response.text ?? '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`myTennisPal server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
