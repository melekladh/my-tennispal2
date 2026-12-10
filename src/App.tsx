import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Camera, LogOut, Square, Upload } from 'lucide-react';
import { TopBar, type NavTab } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { PoseViewport } from './components/PoseViewport';
import { MetricsTable } from './components/MetricsTable';
import { KinematicChart } from './components/KinematicChart';
import { CoachReportPanel } from './components/CoachReportPanel';
import { CompareView } from './components/CompareView';
import { DrillsView } from './components/DrillsView';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { OnboardingFlow, type GateStage } from './components/OnboardingFlow';
import { PaywallScreen } from './components/PaywallScreen';
import { SignInScreen } from './components/SignInScreen';
import { LandingPage } from './components/landing/LandingPage';
import { SAMPLE_PRESETS, type SamplePreset } from './data/samplesAndDrills';
import { analyzeImageElement, analyzeVideoElement } from './lib/poseEngine';
import { deleteVideoBlob, loadVideoBlobUrl, saveVideoBlob } from './lib/videoStorage';
import { trackEvent } from './lib/analytics';
import {
  createPolarCheckout,
  createPolarPortalSession,
  fetchPolarConfig,
  fetchSubscriptionStatus,
  getAuthHeaders,
  verifyPolarCheckout,
  type PolarPlanTier,
  type PolarPublicConfig,
  type PolarSubscriptionStatus,
} from './lib/polar';
import {
  auth,
  deleteUserSession,
  loadUserProfile,
  saveSessionSummary,
  saveUserProfile,
  signInWithGoogle,
  signOutUser,
  subscribeUserSessions,
  type StoredSessionMetadata,
} from './lib/firebase';
import type {
  CoachChatMessage,
  CoachingReport,
  DominantHand,
  PlayerProfile,
  SessionPhase,
  StrokeSession,
  StrokeType,
} from './types/tennis';

const STORAGE_KEY = 'baselinelab_sessions_v1';
const PROFILE_STORAGE_KEY = 'mytennispal_profile_v2';
const VIDEO_GATE_PREFIX = 'mytennispal_video_gate_';

function mapImproveFocusToStroke(focus?: string): StrokeType {
  const lower = (focus ?? '').toLowerCase();
  if (lower === 'backhand') return 'backhand';
  if (lower === 'serve') return 'serve';
  if (lower === 'volley') return 'volley';
  return 'forehand';
}

function loadStoredProfile(): PlayerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerProfile;
    return parsed?.courtSurface ? parsed : null;
  } catch {
    return null;
  }
}

function loadStoredSessions(): StrokeSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((s: StrokeSession) => {
      if (s.frames?.length > 1 && s.mediaKind === 'image' && !s.isBuiltInSample) {
        return { ...s, mediaKind: 'video', mediaUrl: '' };
      }
      return s;
    });
  } catch {
    return [];
  }
}

function persistSessions(sessions: StrokeSession[]) {
  try {
    // Preserve mediaKind so video sessions keep their controls; blob URLs are rehydrated from IndexedDB
    const serializable = sessions.slice(0, 12).map((s) => ({
      ...s,
      mediaUrl: s.mediaUrl.startsWith('blob:') ? '' : s.mediaUrl,
      frames: s.frames.slice(0, 90),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore quota errors gracefully
  }
}

function hasVideoGateFlag(uid: string): boolean {
  try {
    return localStorage.getItem(`${VIDEO_GATE_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

function setVideoGateFlag(uid: string) {
  try {
    localStorage.setItem(`${VIDEO_GATE_PREFIX}${uid}`, '1');
  } catch {
    // Ignore
  }
}

function hasInitialCheckoutRedirect(): boolean {
  try {
    return Boolean(new URLSearchParams(window.location.search).get('checkout_id'));
  } catch {
    return false;
  }
}

type AppRoute =
  | '/'
  | '/signin'
  | '/signup'
  | '/onboarding'
  | '/paywall'
  | '/upload'
  | '/app'
  | '/compare'
  | '/drills'
  | '/history'
  | '/profile';

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
      return '/';
    case '/signin':
    case '/login':
      return '/signin';
    case '/signup':
    case '/register':
      return '/signup';
    case '/onboarding':
      return '/onboarding';
    case '/paywall':
    case '/pricing':
      return '/paywall';
    case '/upload':
      return '/upload';
    case '/app':
    case '/analyze':
    case '/studio':
      return '/app';
    case '/compare':
      return '/compare';
    case '/drills':
      return '/drills';
    case '/history':
      return '/history';
    case '/profile':
      return '/profile';
    default:
      return '/';
  }
}

function getInitialTabFromRoute(route: AppRoute): NavTab {
  if (route === '/compare' || route === '/drills' || route === '/history') {
    return route.slice(1) as NavTab;
  }
  return 'analyze';
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const webcamTimerRef = useRef<number | null>(null);

  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname),
  );

  // Firebase Auth & Firestore Onboarding Gate State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [hasCompletedVideoGate, setHasCompletedVideoGate] = useState(false);
  const [subscriptionResolved, setSubscriptionResolved] = useState(false);
  const [isVerifyingCheckout, setIsVerifyingCheckout] = useState(hasInitialCheckoutRedirect);
  const isCreatingOnboardingAccountRef = useRef(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isViewingProfile, setIsViewingProfile] = useState(
    () => normalizeRoute(window.location.pathname) === '/profile',
  );

  // Polar Billing State
  const [polarConfig, setPolarConfig] = useState<PolarPublicConfig | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<PolarSubscriptionStatus | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    getInitialTabFromRoute(normalizeRoute(window.location.pathname)),
  );
  const [sessions, setSessions] = useState<StrokeSession[]>(() => loadStoredSessions());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const stored = loadStoredSessions();
    return stored[0]?.id ?? null;
  });
  const [activeFrameIdx, setActiveFrameIdx] = useState(0);

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(() =>
    loadStoredProfile(),
  );

  // Capture / analysis configuration controls
  const [strokeType, setStrokeType] = useState<StrokeType>(() =>
    mapImproveFocusToStroke(loadStoredProfile()?.improveFocus),
  );
  const [dominantHand, setDominantHand] = useState<DominantHand>(
    () => loadStoredProfile()?.dominantHand ?? 'right',
  );
  const [phase, setPhase] = useState<SessionPhase>('before');
  const [playerGoal, setPlayerGoal] = useState(() => loadStoredProfile()?.mainGoal ?? '');

  // Processing & AI request states
  const [isProcessingPose, setIsProcessingPose] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [poseError, setPoseError] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [isLoadingSamplePair, setIsLoadingSamplePair] = useState(false);

  // Webcam recording states
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [isRecordingWebcam, setIsRecordingWebcam] = useState(false);
  const [recordingCountdown, setRecordingCountdown] = useState(4);

  // Coach Q&A state per session
  const [chatBySession, setChatBySession] = useState<Record<string, CoachChatMessage[]>>({});
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0] ?? null;

  // Load public Polar plan config once
  useEffect(() => {
    void fetchPolarConfig()
      .then(setPolarConfig)
      .catch(() => undefined);
  }, []);

  const refreshSubscription = useCallback(async (): Promise<PolarSubscriptionStatus | null> => {
    if (!auth.currentUser) {
      setSubscriptionStatus(null);
      setSubscriptionResolved(false);
      return null;
    }
    try {
      const next = await fetchSubscriptionStatus();
      setSubscriptionStatus(next);
      setSubscriptionResolved(true);
      return next;
    } catch {
      setSubscriptionResolved(true);
      return null;
    }
  }, []);

  // Refresh subscription when user returns from hosted Polar Checkout/Portal tab
  useEffect(() => {
    const onFocus = () => {
      if (auth.currentUser) {
        void refreshSubscription();
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshSubscription]);

  const navigateTo = useCallback((route: AppRoute, replace = false) => {
    setCurrentRoute((prev) => (prev === route ? prev : route));
    if (window.location.pathname !== route || window.location.search) {
      if (replace) {
        window.history.replaceState({}, '', route);
      } else {
        window.history.pushState({}, '', route);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = normalizeRoute(window.location.pathname);
      setCurrentRoute(next);
      if (next === '/app') {
        setIsViewingProfile(false);
        setActiveTab('analyze');
      } else if (next === '/compare' || next === '/drills' || next === '/history') {
        setIsViewingProfile(false);
        setActiveTab(next.slice(1) as NavTab);
      } else if (next === '/profile') {
        setIsViewingProfile(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Verify ?checkout_id=... when returning directly from Polar Checkout redirect
  useEffect(() => {
    if (!authReady) return;
    const params = new URLSearchParams(window.location.search);
    const checkoutId = params.get('checkout_id');
    if (!checkoutId) {
      setIsVerifyingCheckout(false);
      return;
    }
    if (!currentUser) {
      setIsVerifyingCheckout(false);
      navigateTo('/signin', true);
      return;
    }

    setIsVerifyingCheckout(true);
    let verifiedPro = false;
    void verifyPolarCheckout(checkoutId)
      .then((res) => {
        setSubscriptionStatus(res.subscription);
        setSubscriptionResolved(true);
        verifiedPro = Boolean(res.verified || res.subscription.isPro);
        if (verifiedPro) {
          trackEvent('subscription_activated', { source: 'polar_redirect' });
        }
      })
      .catch(() => undefined)
      .finally(() => {
        setIsVerifyingCheckout(false);
        const dest: AppRoute = verifiedPro
          ? hasCompletedVideoGate
            ? '/app'
            : '/upload'
          : '/paywall';
        navigateTo(dest, true);
      });
  }, [authReady, currentUser, hasCompletedVideoGate, navigateTo]);

  // Listen to Firebase Auth state & hydrate profile + subscription status
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setHasCompletedVideoGate(false);
        setSubscriptionStatus(null);
        setSubscriptionResolved(false);
        isCreatingOnboardingAccountRef.current = false;
        setAuthReady(true);
        return;
      }

      setSubscriptionResolved(false);
      try {
        const remoteProfile = await loadUserProfile(user.uid);
        if (remoteProfile && !isCreatingOnboardingAccountRef.current) {
          setPlayerProfile(remoteProfile);
          setStrokeType(mapImproveFocusToStroke(remoteProfile.improveFocus));
          setDominantHand(remoteProfile.dominantHand);
          setPlayerGoal(`${remoteProfile.mainGoal} (${remoteProfile.improveFocus})`);
          try {
            localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(remoteProfile));
          } catch {
            // Ignore
          }
        }
        const alreadyUploaded =
          hasVideoGateFlag(user.uid) ||
          loadStoredSessions().some((s) => !s.isBuiltInSample);
        setHasCompletedVideoGate(alreadyUploaded);
        await refreshSubscription();
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [refreshSubscription]);

  // Subscribe to user's Firestore stroke sessions once authenticated and profile exists
  useEffect(() => {
    if (!authReady || !currentUser || !playerProfile) return;

    const unsub = subscribeUserSessions(currentUser.uid, (remoteDocs: StoredSessionMetadata[]) => {
      if (remoteDocs.some((d) => !d.isBuiltInSample)) {
        setVideoGateFlag(currentUser.uid);
        setHasCompletedVideoGate(true);
      }

      setSessions((prev) => {
        const prevMap = new Map(prev.map((s) => [s.id, s]));
        const mergedRemote: StrokeSession[] = remoteDocs.map((doc) => {
          const existing = prevMap.get(doc.id);
          if (existing) {
            return {
              ...existing,
              report: existing.report ?? doc.report,
            };
          }
          return {
            id: doc.id,
            title: doc.title,
            strokeType: doc.strokeType,
            dominantHand: doc.dominantHand,
            phase: doc.phase,
            mediaKind: doc.mediaKind,
            mediaUrl: '',
            keyframeDataUrl: '',
            rawKeyframeDataUrl: '',
            createdAt: doc.clientCreatedAt,
            frames: [],
            summary: doc.summary,
            report: doc.report,
            isBuiltInSample: doc.isBuiltInSample,
          };
        });

        const remoteIds = new Set(remoteDocs.map((d) => d.id));
        const localOnly = prev.filter((s) => !remoteIds.has(s.id));
        const next = [...localOnly, ...mergedRemote];
        return next;
      });
    });

    return () => unsub();
  }, [authReady, currentUser, playerProfile]);

  useEffect(() => {
    persistSessions(sessions);
  }, [sessions]);

  // Rehydrate video blob URLs from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    const hydrateVideos = async () => {
      const candidates = sessions.filter((s) => s.mediaKind === 'video' && !s.mediaUrl);
      if (candidates.length === 0) return;

      const resolved = await Promise.all(
        candidates.map(async (s) => ({
          id: s.id,
          url: await loadVideoBlobUrl(s.id),
        })),
      );
      if (cancelled) return;

      const urlMap = new Map(resolved.map((r) => [r.id, r.url]));
      setSessions((prev) =>
        prev.map((s) => {
          if (s.mediaKind === 'video' && !s.mediaUrl) {
            const restored = urlMap.get(s.id);
            if (restored) {
              return { ...s, mediaUrl: restored };
            }
          }
          return s;
        }),
      );
    };
    hydrateVideos();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncSessionToFirestore = useCallback(
    (session: StrokeSession) => {
      if (!currentUser || !playerProfile) return;
      void saveSessionSummary(currentUser.uid, session);
    },
    [currentUser, playerProfile],
  );

  const runSamplePreset = useCallback(
    async (preset: SamplePreset) => {
      setPoseError(null);
      setReportError(null);
      setIsProcessingPose(true);
      setProgressPct(45);

      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load court sample image.'));
          img.src = preset.imageUrl;
        });

        const { frames, summary, annotatedDataUrl, rawDataUrl } = await analyzeImageElement(
          img,
          preset.dominantHand,
          preset.strokeType,
        );
        setProgressPct(100);

        const newSession: StrokeSession = {
          id: `${preset.id}-${Date.now()}`,
          title: preset.title,
          strokeType: preset.strokeType,
          dominantHand: preset.dominantHand,
          phase: preset.phase,
          mediaKind: 'image',
          mediaUrl: preset.imageUrl,
          keyframeDataUrl: annotatedDataUrl,
          rawKeyframeDataUrl: rawDataUrl,
          createdAt: new Date().toISOString(),
          frames,
          summary,
          isBuiltInSample: true,
        };

        setStrokeType(preset.strokeType);
        setDominantHand(preset.dominantHand);
        setPhase(preset.phase);
        setPlayerGoal(preset.goalHint);
        setActiveFrameIdx(0);
        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        syncSessionToFirestore(newSession);
        trackEvent('stroke_analyzed', {
          source: 'sample',
          strokeType: preset.strokeType,
          phase: preset.phase,
          frameCount: frames.length,
        });
        return newSession;
      } catch (err) {
        setPoseError(err instanceof Error ? err.message : 'Unable to process sample image.');
        return null;
      } finally {
        setIsProcessingPose(false);
        setProgressPct(0);
      }
    },
    [syncSessionToFirestore],
  );

  const handleLoadSamplePair = async () => {
    setIsLoadingSamplePair(true);
    try {
      const hasBefore = sessions.some((s) => s.phase === 'before');
      const hasRetest = sessions.some((s) => s.phase === 'retest');
      if (!hasBefore) {
        await runSamplePreset(SAMPLE_PRESETS[0]);
      }
      if (!hasRetest) {
        await runSamplePreset(SAMPLE_PRESETS[1]);
      }
    } finally {
      setIsLoadingSamplePair(false);
    }
  };

  const processVideoBlobOrFile = async (
    url: string,
    title: string,
    selectedStroke: StrokeType,
    selectedHand: DominantHand,
    selectedPhase: SessionPhase,
    blob?: Blob,
  ) => {
    setPoseError(null);
    setReportError(null);
    setIsProcessingPose(true);
    setProgressPct(5);

    try {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = url;

      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Could not decode this video file in your browser.'));
      });

      const { frames, summary, annotatedDataUrl, rawDataUrl } = await analyzeVideoElement(
        video,
        selectedHand,
        selectedStroke,
        (pct) => setProgressPct(pct),
      );

      const sessionId = `clip-${Date.now()}`;
      if (blob) {
        await saveVideoBlob(sessionId, blob);
      }

      const newSession: StrokeSession = {
        id: sessionId,
        title,
        strokeType: selectedStroke,
        dominantHand: selectedHand,
        phase: selectedPhase,
        mediaKind: 'video',
        mediaUrl: url,
        keyframeDataUrl: annotatedDataUrl,
        rawKeyframeDataUrl: rawDataUrl,
        createdAt: new Date().toISOString(),
        frames,
        summary,
      };

      setActiveFrameIdx(summary.peakFrameIndex);
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setIsViewingProfile(false);
      setActiveTab('analyze');
      if (currentUser) {
        setVideoGateFlag(currentUser.uid);
        setHasCompletedVideoGate(true);
        syncSessionToFirestore(newSession);
        if (currentRoute === '/upload') {
          navigateTo('/app', true);
        }
      }
      trackEvent('stroke_analyzed', {
        source: title.startsWith('Camera Capture') ? 'webcam' : 'upload_video',
        strokeType: selectedStroke,
        phase: selectedPhase,
        frameCount: frames.length,
      });
    } catch (err) {
      setPoseError(err instanceof Error ? err.message : 'Video pose extraction failed.');
    } finally {
      setIsProcessingPose(false);
      setProgressPct(0);
    }
  };

  const processSelectedFile = async (file: File, requireVideo = false) => {
    stopWebcam();
    const url = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^.]+$/, '').slice(0, 42) || 'Uploaded Stroke';

    if (file.type.startsWith('video/')) {
      await processVideoBlobOrFile(url, cleanTitle, strokeType, dominantHand, phase, file);
      return;
    }

    if (!requireVideo && file.type.startsWith('image/')) {
      setPoseError(null);
      setReportError(null);
      setIsProcessingPose(true);
      setProgressPct(45);
      try {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load uploaded image.'));
          img.src = url;
        });

        const { frames, summary, annotatedDataUrl, rawDataUrl } = await analyzeImageElement(
          img,
          dominantHand,
          strokeType,
        );
        const newSession: StrokeSession = {
          id: `img-${Date.now()}`,
          title: cleanTitle,
          strokeType,
          dominantHand,
          phase,
          mediaKind: 'image',
          mediaUrl: rawDataUrl,
          keyframeDataUrl: annotatedDataUrl,
          rawKeyframeDataUrl: rawDataUrl,
          createdAt: new Date().toISOString(),
          frames,
          summary,
        };
        setActiveFrameIdx(0);
        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        setIsViewingProfile(false);
        setActiveTab('analyze');
        syncSessionToFirestore(newSession);
        trackEvent('stroke_analyzed', {
          source: 'upload_image',
          strokeType,
          phase,
          frameCount: frames.length,
        });
      } catch (err) {
        setPoseError(err instanceof Error ? err.message : 'Image pose detection failed.');
      } finally {
        setIsProcessingPose(false);
        setProgressPct(0);
        URL.revokeObjectURL(url);
      }
      return;
    }

    URL.revokeObjectURL(url);
    setPoseError(
      requireVideo
        ? 'Please upload a video file (MP4, MOV, or WebM) of your tennis stroke.'
        : 'Unsupported file format. Please upload an MP4, MOV, WebM video or JPG/PNG photo.',
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processSelectedFile(file, false);
  };

  const stopWebcam = useCallback(() => {
    if (webcamTimerRef.current) {
      window.clearInterval(webcamTimerRef.current);
      webcamTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setWebcamStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    setIsRecordingWebcam(false);
    setRecordingCountdown(4);
  }, []);

  const handleToggleWebcam = async () => {
    if (webcamStream) {
      stopWebcam();
      return;
    }
    setPoseError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setWebcamStream(stream);
    } catch {
      setPoseError(
        'Camera permission denied or unavailable. You can upload a phone clip instead.',
      );
    }
  };

  const handleStartWebcamRecording = () => {
    if (!webcamStream || isRecordingWebcam) return;
    const chunks: Blob[] = [];
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';

    const recorder = new MediaRecorder(webcamStream, { mimeType });
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const streamToStop = webcamStream;
      setWebcamStream(null);
      streamToStop.getTracks().forEach((t) => t.stop());
      setIsRecordingWebcam(false);
      await processVideoBlobOrFile(
        url,
        `Camera Capture (${strokeType})`,
        strokeType,
        dominantHand,
        phase,
        blob,
      );
    };

    setIsRecordingWebcam(true);
    setRecordingCountdown(4);
    recorder.start();

    let remaining = 4;
    webcamTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      setRecordingCountdown(remaining);
      if (remaining <= 0) {
        if (webcamTimerRef.current) {
          window.clearInterval(webcamTimerRef.current);
          webcamTimerRef.current = null;
        }
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    }, 1000);
  };

  const handleSaveProfile = async (profile: PlayerProfile, user: User) => {
    await saveUserProfile(user.uid, user.email ?? '', profile);
    setPlayerProfile(profile);
    setStrokeType(mapImproveFocusToStroke(profile.improveFocus));
    setDominantHand(profile.dominantHand);
    setPlayerGoal(`${profile.mainGoal} (${profile.improveFocus})`);
    setIsEditingProfile(false);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  };

  const handleGenerateReport = async () => {
    if (!activeSession) return;
    setIsGeneratingReport(true);
    setReportError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/coach/analyze', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          strokeType: activeSession.strokeType,
          dominantHand: activeSession.dominantHand,
          phase: activeSession.phase,
          summary: activeSession.summary,
          frameCount: activeSession.frames.length,
          keyframeDataUrl: activeSession.rawKeyframeDataUrl,
          playerGoal: playerGoal.trim() || undefined,
          playerProfile: playerProfile ?? undefined,
        }),
      });

      const rawText = await res.text();
      let data: CoachingReport & { error?: string } = {} as CoachingReport & { error?: string };
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          res.ok
            ? 'Received an unexpected response from the coaching server.'
            : `Coaching server error (${res.status}). Check Render logs and GEMINI_API_KEY.`,
        );
      }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI coaching report.');
      }

      const report: CoachingReport = data;
      const updatedSession = { ...activeSession, report };
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? updatedSession : s)),
      );
      syncSessionToFirestore(updatedSession);
      trackEvent('coach_report_generated', {
        strokeType: activeSession.strokeType,
        phase: activeSession.phase,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setReportError(
          'Coaching request timed out. Please try again in a few seconds.',
        );
      } else {
        setReportError(err instanceof Error ? err.message : 'Unable to generate coaching report.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsGeneratingReport(false);
    }
  };

  const handleSendChat = async (text: string) => {
    if (!activeSession) return;
    const sessionId = activeSession.id;
    const userMsg: CoachChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const existing = chatBySession[sessionId] ?? [];
    const updatedHistory = [...existing, userMsg];
    setChatBySession((prev) => ({ ...prev, [sessionId]: updatedHistory }));
    setIsChatLoading(true);
    setChatError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          history: existing,
          sessionContext: activeSession,
          playerProfile: playerProfile ?? undefined,
        }),
      });
      const rawText = await res.text();
      let data: { reply?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Coach server error (${res.status}). Please retry.`);
      }
      if (!res.ok) {
        throw new Error(data.error || 'Coach response failed.');
      }
      const assistantMsg: CoachChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply ?? '',
        timestamp: new Date().toISOString(),
      };
      setChatBySession((prev) => ({
        ...prev,
        [sessionId]: [...updatedHistory, assistantMsg],
      }));
      trackEvent('coach_chat_sent', {
        strokeType: activeSession.strokeType,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setChatError('Coach request timed out. Please try again.');
      } else {
        setChatError(err instanceof Error ? err.message : 'Unable to reach AI coach.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsChatLoading(false);
    }
  };

  const handleDeleteSession = (id: string) => {
    deleteVideoBlob(id);
    if (currentUser) {
      void deleteUserSession(currentUser.uid, id);
    }
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeSessionId === id) {
        setActiveSessionId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleStartPolarCheckout = useCallback(async (plan: PolarPlanTier) => {
    trackEvent('checkout_started', { plan, provider: 'polar' });
    return createPolarCheckout(plan);
  }, []);

  const handleOpenPolarPortal = useCallback(async () => {
    trackEvent('billing_portal_opened', { provider: 'polar' });
    return createPolarPortalSession();
  }, []);

  const handleOnboardingAccountCreated = useCallback(() => {
    isCreatingOnboardingAccountRef.current = true;
  }, []);

  const resolveTargetAppRoute = useCallback((): AppRoute => {
    if (!currentUser || !playerProfile) return '/onboarding';
    if (!subscriptionStatus?.isPro) return '/paywall';
    if (!hasCompletedVideoGate) return '/upload';
    return '/app';
  }, [currentUser, playerProfile, subscriptionStatus?.isPro, hasCompletedVideoGate]);

  // Keep protected routes & auth routes in sync with actual auth/gate state
  useEffect(() => {
    if (!authReady || isVerifyingCheckout) return;
    if (currentUser && playerProfile && !subscriptionResolved) return;

    if (currentRoute === '/') return;

    if (currentRoute === '/signin') {
      if (currentUser) {
        navigateTo(resolveTargetAppRoute(), true);
      }
      return;
    }

    if (currentRoute === '/onboarding' || currentRoute === '/signup') {
      if (
        currentUser &&
        playerProfile &&
        !isEditingProfile &&
        !isCreatingOnboardingAccountRef.current
      ) {
        navigateTo(resolveTargetAppRoute(), true);
      }
      return;
    }

    if (currentRoute === '/paywall') {
      if (!currentUser) {
        navigateTo('/signin', true);
      } else if (!playerProfile) {
        navigateTo('/onboarding', true);
      } else if (subscriptionStatus?.isPro) {
        navigateTo(hasCompletedVideoGate ? '/app' : '/upload', true);
      }
      return;
    }

    if (currentRoute === '/upload') {
      if (!currentUser) {
        navigateTo('/signin', true);
      } else if (!playerProfile) {
        navigateTo('/onboarding', true);
      } else if (!subscriptionStatus?.isPro) {
        navigateTo('/paywall', true);
      } else if (hasCompletedVideoGate) {
        navigateTo('/app', true);
      }
      return;
    }

    // Studio routes: /app, /compare, /drills, /history, /profile
    if (!currentUser) {
      navigateTo('/signin', true);
    } else if (!playerProfile) {
      navigateTo('/onboarding', true);
    } else if (!subscriptionStatus?.isPro) {
      navigateTo('/paywall', true);
    } else if (!hasCompletedVideoGate) {
      navigateTo('/upload', true);
    }
  }, [
    authReady,
    isVerifyingCheckout,
    currentUser,
    playerProfile,
    subscriptionResolved,
    subscriptionStatus?.isPro,
    hasCompletedVideoGate,
    currentRoute,
    isEditingProfile,
    navigateTo,
    resolveTargetAppRoute,
  ]);

  const handleOnboardingStageChange = useCallback(
    (stage: GateStage) => {
      if (isEditingProfile) return;
      if (stage === 'account') {
        navigateTo('/signup', true);
      } else if (stage === 'paywall') {
        navigateTo('/paywall', true);
      } else if (stage === 'upload') {
        navigateTo('/upload', true);
      } else if (stage === 'questions' || stage === 'building' || stage === 'plan_ready') {
        navigateTo('/onboarding', true);
      }
    },
    [isEditingProfile, navigateTo],
  );

  const handleSignOut = async () => {
    stopWebcam();
    await signOutUser();
    setPlayerProfile(null);
    setHasCompletedVideoGate(false);
    isCreatingOnboardingAccountRef.current = false;
    setSubscriptionStatus(null);
    setSubscriptionResolved(false);
    setIsEditingProfile(false);
    setIsViewingProfile(false);
    navigateTo('/', true);
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  // Route: / (Landing Page)
  if (currentRoute === '/' && !isVerifyingCheckout) {
    return (
      <LandingPage
        isSignedIn={Boolean(currentUser)}
        onSignIn={() => navigateTo('/signin')}
        onLaunchApp={() => {
          if (currentUser) {
            navigateTo(resolveTargetAppRoute());
          } else {
            navigateTo('/onboarding');
          }
        }}
      />
    );
  }

  // Loading gate while verifying initial Firebase Auth, checkout redirect, or subscription state
  if (!authReady || isVerifyingCheckout || (currentUser && playerProfile && !subscriptionResolved)) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-display text-2xl font-bold tracking-tight text-slate-900">
            mytennispal
          </div>
          <p className="text-sm text-slate-600">
            {isVerifyingCheckout ? 'Verifying your membership...' : 'Loading your coaching studio...'}
          </p>
        </div>
      </div>
    );
  }

  // Route: /signin
  if (currentRoute === '/signin' && !currentUser) {
    return (
      <SignInScreen
        onSignInGoogle={signInWithGoogle}
        onNavigateOnboarding={() => navigateTo('/onboarding')}
        onGoHome={() => navigateTo('/')}
      />
    );
  }

  // Gate 1 / Routes: /onboarding, /signup (or editing profile inside studio)
  if (!currentUser || !playerProfile || isEditingProfile) {
    return (
      <OnboardingFlow
        initialStage="questions"
        initialProfile={playerProfile}
        currentUser={currentUser}
        isEditMode={isEditingProfile}
        onCancelEdit={() => setIsEditingProfile(false)}
        onBackToLanding={() => navigateTo('/')}
        onStageChange={handleOnboardingStageChange}
        onSignInGoogle={signInWithGoogle}
        onSaveProfile={handleSaveProfile}
        onAccountCreated={handleOnboardingAccountCreated}
        polarConfig={polarConfig}
        subscriptionStatus={subscriptionStatus}
        onStartCheckout={handleStartPolarCheckout}
        onRefreshSubscription={refreshSubscription}
        strokeType={strokeType}
        dominantHand={dominantHand}
        onChangeStrokeType={setStrokeType}
        onChangeDominantHand={setDominantHand}
        onUploadVideoFile={(file) => {
          void processSelectedFile(file, true);
        }}
        webcamStream={webcamStream}
        isRecordingWebcam={isRecordingWebcam}
        recordingCountdown={recordingCountdown}
        onToggleWebcam={handleToggleWebcam}
        onStartWebcamRecording={handleStartWebcamRecording}
        isProcessingPose={isProcessingPose}
        progressPct={progressPct}
        poseError={poseError}
      />
    );
  }

  // Gate 2 / Route: /paywall
  if (!subscriptionStatus?.isPro) {
    return (
      <PaywallScreen
        polarConfig={polarConfig}
        subscriptionStatus={subscriptionStatus}
        onStartCheckout={handleStartPolarCheckout}
        onRefreshSubscription={refreshSubscription}
        onSignOut={handleSignOut}
        onGoHome={() => navigateTo('/')}
        showBrandHeader
      />
    );
  }

  // Gate 3 / Route: /upload
  if (!hasCompletedVideoGate) {
    return (
      <OnboardingFlow
        initialStage="upload"
        initialProfile={playerProfile}
        currentUser={currentUser}
        onBackToLanding={() => navigateTo('/')}
        onSignInGoogle={signInWithGoogle}
        onSaveProfile={handleSaveProfile}
        polarConfig={polarConfig}
        subscriptionStatus={subscriptionStatus}
        onStartCheckout={handleStartPolarCheckout}
        onRefreshSubscription={refreshSubscription}
        strokeType={strokeType}
        dominantHand={dominantHand}
        onChangeStrokeType={setStrokeType}
        onChangeDominantHand={setDominantHand}
        onUploadVideoFile={(file) => {
          void processSelectedFile(file, true);
        }}
        webcamStream={webcamStream}
        isRecordingWebcam={isRecordingWebcam}
        recordingCountdown={recordingCountdown}
        onToggleWebcam={handleToggleWebcam}
        onStartWebcamRecording={handleStartWebcamRecording}
        isProcessingPose={isProcessingPose}
        progressPct={progressPct}
        poseError={poseError}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,image/*"
        onChange={handleFileUpload}
        className="hidden"
        aria-hidden="true"
      />

      <TopBar
        activeTab={activeTab}
        isPro={Boolean(subscriptionStatus?.isPro)}
        onSelectTab={(tab) => {
          if (tab !== 'analyze') stopWebcam();
          setIsViewingProfile(false);
          setActiveTab(tab);
          navigateTo(tab === 'analyze' ? '/app' : (`/${tab}` as AppRoute));
          trackEvent('tab_changed', { tab });
        }}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24">
        {isViewingProfile ? (
          <ProfileView
            profile={playerProfile}
            userEmail={currentUser.email}
            sessionCount={sessions.length}
            polarConfig={polarConfig}
            subscriptionStatus={subscriptionStatus}
            onStartCheckout={handleStartPolarCheckout}
            onOpenPortal={handleOpenPolarPortal}
            onRefreshSubscription={refreshSubscription}
            onEditProfile={() => setIsEditingProfile(true)}
            onSignOut={handleSignOut}
          />
        ) : (
          <>
            {activeTab === 'analyze' && (
          <div className="space-y-6">
            {/* Studio Configuration & Source Toolbar */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    Stroke Biomechanics Studio
                  </h1>
                  <div className="text-xs sm:text-sm text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                    <span>
                      {playerProfile.name ? `${playerProfile.name} · ` : ''}
                      {playerProfile.skillLevel} · {playerProfile.courtSurface} Court ·{' '}
                      {playerProfile.playingStyle} · {playerProfile.sessionDuration}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(true)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
                    >
                      Edit Profile
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap"
                    >
                      <LogOut className="w-3 h-3" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleWebcam}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      webcamStream
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{webcamStream ? 'Close Camera' : 'Record Webcam'}</span>
                  </button>

                  {webcamStream && (
                    <button
                      type="button"
                      onClick={handleStartWebcamRecording}
                      disabled={isRecordingWebcam}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isRecordingWebcam ? `Capturing (${recordingCountdown}s)` : 'Capture 4s Swing'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Choose Video / Photo</span>
                  </button>
                </div>
              </div>

              {/* Stroke Config & Built-In Court Samples */}
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Stroke Type */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    {(['forehand', 'backhand', 'serve', 'volley'] as StrokeType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setStrokeType(type)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                          strokeType === type
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  {/* Dominant Hand */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    {(['right', 'left'] as DominantHand[]).map((hand) => (
                      <button
                        key={hand}
                        type="button"
                        onClick={() => setDominantHand(hand)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                          dominantHand === hand
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {hand === 'right' ? 'Right-Handed' : 'Left-Handed'}
                      </button>
                    ))}
                  </div>

                  {/* Phase */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    {(['before', 'retest'] as SessionPhase[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPhase(p)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          phase === p
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {p === 'before' ? 'Baseline (Before)' : 'Retest (After)'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Built-in Real Court Samples */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500 whitespace-nowrap">Court samples:</span>
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isProcessingPose}
                      onClick={() => {
                        stopWebcam();
                        runSamplePreset(preset);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>

              {poseError && (
                <div
                  role="alert"
                  className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {poseError}
                </div>
              )}
            </section>

            {/* Primary Split Workbench */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Pose Viewport + Kinematic Chart + Quantitative Benchmarks */}
              <div className="lg:col-span-7 space-y-6">
                <PoseViewport
                  session={activeSession}
                  activeFrameIdx={activeFrameIdx}
                  onSelectFrameIdx={setActiveFrameIdx}
                  dominantHand={dominantHand}
                  isProcessing={isProcessingPose}
                  progressPct={progressPct}
                  webcamStream={webcamStream}
                  isRecordingWebcam={isRecordingWebcam}
                  recordingCountdown={recordingCountdown}
                  onRequestUpload={() => fileInputRef.current?.click()}
                />

                {activeSession && (
                  <KinematicChart
                    frames={activeSession.frames}
                    activeFrameIdx={activeFrameIdx}
                    peakFrameIdx={activeSession.summary.peakFrameIndex}
                    onSelectFrame={(idx) => setActiveFrameIdx(idx)}
                  />
                )}

                {activeSession && <MetricsTable session={activeSession} />}
              </div>

              {/* Right Column: AI Coach Diagnostic & Multi-turn Q&A */}
              <div className="lg:col-span-5">
                {activeSession ? (
                  <CoachReportPanel
                    session={activeSession}
                    playerGoal={playerGoal}
                    onChangePlayerGoal={setPlayerGoal}
                    onGenerateReport={handleGenerateReport}
                    isGenerating={isGeneratingReport}
                    reportError={reportError}
                    chatMessages={chatBySession[activeSession.id] ?? []}
                    onSendChat={handleSendChat}
                    isChatLoading={isChatLoading}
                    chatError={chatError}
                    onNavigateDrills={() => setActiveTab('drills')}
                  />
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                    Load a court sample or upload a clip to generate your AI coaching report.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'compare' && (
          <CompareView
            sessions={sessions}
            onLoadSamplePair={handleLoadSamplePair}
            isLoadingSamplePair={isLoadingSamplePair}
          />
        )}

        {activeTab === 'drills' && <DrillsView activeSession={activeSession} />}

        {activeTab === 'history' && (
          <HistoryView
            sessions={sessions}
            activeSessionId={activeSession?.id ?? null}
            onSelectSession={(id) => {
              setActiveSessionId(id);
              setActiveFrameIdx(0);
            }}
            onDeleteSession={handleDeleteSession}
            onNavigateAnalyze={() => {
              setIsViewingProfile(false);
              setActiveTab('analyze');
            }}
          />
        )}
          </>
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        isProfileActive={isViewingProfile}
        onSelectTab={(tab) => {
          if (tab !== 'analyze') stopWebcam();
          setIsViewingProfile(false);
          setActiveTab(tab);
          navigateTo(tab === 'analyze' ? '/app' : (`/${tab}` as AppRoute));
          trackEvent('tab_changed', { tab, source: 'bottom_nav' });
        }}
        onSelectProfile={() => {
          stopWebcam();
          setIsViewingProfile(true);
          navigateTo('/profile');
          trackEvent('tab_changed', { tab: 'profile', source: 'bottom_nav' });
        }}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />
    </div>
  );
}
