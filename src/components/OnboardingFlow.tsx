import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  CreditCard,
  ExternalLink,
  RefreshCw,
  Square,
  Upload,
  Video,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BackhandStyle,
  CourtSurface,
  DominantHand,
  PlayerProfile,
  StrokeType,
} from '../types/tennis';
import type { PolarPlanTier, PolarPublicConfig, PolarSubscriptionStatus } from '../lib/polar';
import { trackEvent } from '../lib/analytics';

export type GateStage =
  | 'welcome'
  | 'questions'
  | 'building'
  | 'plan_ready'
  | 'account'
  | 'paywall'
  | 'upload';

interface OnboardingFlowProps {
  initialStage: 'questions' | 'account' | 'paywall' | 'upload';
  initialProfile: PlayerProfile | null;
  currentUser: User | null;
  isEditMode?: boolean;
  onCancelEdit?: () => void;
  onSignInGoogle: () => Promise<User>;
  onSaveProfile: (profile: PlayerProfile, user: User) => Promise<void>;
  onAccountCreated?: () => void;
  // Polar billing props
  polarConfig?: PolarPublicConfig | null;
  subscriptionStatus?: PolarSubscriptionStatus | null;
  onStartCheckout?: (plan: PolarPlanTier) => Promise<{ checkoutUrl: string; checkoutId: string }>;
  onRefreshSubscription?: () => Promise<PolarSubscriptionStatus | null>;
  onSkipPaywall?: () => void;
  // Video gate controls
  strokeType: StrokeType;
  dominantHand: DominantHand;
  onChangeStrokeType: (stroke: StrokeType) => void;
  onChangeDominantHand: (hand: DominantHand) => void;
  onUploadVideoFile: (file: File) => void;
  webcamStream: MediaStream | null;
  isRecordingWebcam: boolean;
  recordingCountdown: number;
  onToggleWebcam: () => void;
  onStartWebcamRecording: () => void;
  isProcessingPose: boolean;
  progressPct: number;
  poseError: string | null;
}

const GENDER_OPTIONS: PlayerProfile['gender'][] = [
  'Male',
  'Female',
  'Non-binary',
  'Prefer not to say',
];

const COURT_OPTIONS: Array<{ label: string; sub: string; value: CourtSurface }> = [
  { label: 'Hard Court', sub: 'True bounce · Acrylic / concrete', value: 'Hard' },
  { label: 'Grass Court', sub: 'Low skid · Fast reaction time', value: 'Grass' },
  { label: 'Clay Court', sub: 'High bounce · Heavy topspin margin', value: 'Clay' },
  { label: 'Indoor / Carpet', sub: 'Consistent pace · Controlled lighting', value: 'Indoor / Carpet' },
];

const REFERRAL_OPTIONS = [
  'YouTube',
  'Instagram / TikTok',
  'Friend or Coach',
  'Google Search',
  'Tennis Club',
  'Other',
];

const DURATION_OPTIONS = [
  "I'm a complete beginner",
  'Less than 6 months',
  '6 months – 2 years',
  '2–5 years',
  'More than 5 years',
];

const LEVEL_OPTIONS = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'Competitive / Professional',
  "I don't know",
];

const FREQUENCY_OPTIONS = [
  "I don't play yet",
  'Once a week',
  '2–3 times a week',
  '4–5 times a week',
  'Almost every day',
];

const COMPETITION_OPTIONS = [
  'Never',
  'Local tournaments',
  'Regional / National tournaments',
  'Professional competitions',
];

const PRIMARY_GOAL_OPTIONS = [
  'Become a better overall player',
  'Improve my technique',
  'Increase my match-winning ability',
  'Improve my physical fitness',
  'Prepare for tournaments',
  'Become a professional player',
];

const IMPROVE_FOCUS_OPTIONS = [
  'Forehand',
  'Backhand',
  'Serve',
  'Volley',
  'Footwork and movement',
  'Mental strength',
  'Everything',
];

const TARGET_ACHIEVEMENT_OPTIONS = [
  'Become a recreational player',
  'Reach an advanced level',
  'Compete in local tournaments',
  'Reach a national ranking',
  'Play professionally',
];

const BACKHAND_OPTIONS: Array<{ label: string; value: BackhandStyle }> = [
  { label: 'One-handed backhand', value: 'one-handed' },
  { label: 'Two-handed backhand', value: 'two-handed' },
  { label: "I don't know", value: 'unknown' },
];

const STYLE_OPTIONS = [
  'Aggressive baseline player',
  'Defensive baseline player',
  'All-court player',
  'Serve-and-volley player',
  'Counterpuncher',
  "I'm not sure yet",
];

const WEAKNESS_OPTIONS = [
  'Forehand consistency',
  'Backhand consistency',
  'Serve accuracy and power',
  'Returning serves',
  'Net play',
  'Movement and positioning',
  'Shot selection',
];

const TRAINING_DAYS_OPTIONS = [
  '1–2 days',
  '3 days',
  '4 days',
  '5 days',
  '6–7 days',
];

const INJURY_OPTIONS = [
  'No injuries',
  'Shoulder',
  'Elbow',
  'Wrist',
  'Back',
  'Knee',
  'Ankle',
  'Other',
];

const PRACTICE_LOCATION_OPTIONS = [
  'Tennis club',
  'Public tennis court',
  'Private court',
  'At home',
  "I don't have access to a court yet",
];

const EQUIPMENT_OPTIONS = [
  'Tennis racket and balls',
  'Resistance bands',
  'Dumbbells / weights',
  'Agility ladder',
  'Gym equipment',
  'No additional equipment',
];

const SESSION_TIME_OPTIONS = [
  '15–20 minutes',
  '30 minutes',
  '45 minutes',
  '60 minutes',
  '90+ minutes',
];

// Question sequence with Cal AI style mid-funnel proof interstitials:
// 0..4 (Q1..Q5), 'proof-curve', 5..11 (Q6..Q12), 'proof-bars', 12..20 (Q13..Q21)
type FlowNode =
  | { kind: 'question'; qIdx: number }
  | { kind: 'interstitial'; id: 'curve' | 'bars' };

const FLOW_NODES: FlowNode[] = [
  { kind: 'question', qIdx: 0 },
  { kind: 'question', qIdx: 1 },
  { kind: 'question', qIdx: 2 },
  { kind: 'question', qIdx: 3 },
  { kind: 'question', qIdx: 4 },
  { kind: 'interstitial', id: 'curve' },
  { kind: 'question', qIdx: 5 },
  { kind: 'question', qIdx: 6 },
  { kind: 'question', qIdx: 7 },
  { kind: 'question', qIdx: 8 },
  { kind: 'question', qIdx: 9 },
  { kind: 'question', qIdx: 10 },
  { kind: 'question', qIdx: 11 },
  { kind: 'interstitial', id: 'bars' },
  { kind: 'question', qIdx: 12 },
  { kind: 'question', qIdx: 13 },
  { kind: 'question', qIdx: 14 },
  { kind: 'question', qIdx: 15 },
  { kind: 'question', qIdx: 16 },
  { kind: 'question', qIdx: 17 },
  { kind: 'question', qIdx: 18 },
  { kind: 'question', qIdx: 19 },
  { kind: 'question', qIdx: 20 },
];

const TOTAL_QUESTIONS = 21;

function CalChoiceTile({
  label,
  sub,
  selected,
  onClick,
}: {
  label: string;
  sub?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all duration-150 flex items-center justify-between gap-3 border ${
        selected
          ? 'bg-slate-950 border-slate-950 text-white shadow-xs'
          : 'bg-slate-100/80 border-transparent text-slate-900 hover:bg-slate-200/75'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm sm:text-[15px] font-medium leading-snug">{label}</div>
        {sub && (
          <div className={`text-xs mt-0.5 ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
            {sub}
          </div>
        )}
      </div>
      <span
        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          selected ? 'bg-white text-slate-950' : 'border border-slate-300 bg-white'
        }`}
        aria-hidden="true"
      >
        {selected && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
    </button>
  );
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialStage,
  initialProfile,
  currentUser,
  isEditMode = false,
  onCancelEdit,
  onSignInGoogle,
  onSaveProfile,
  onAccountCreated,
  polarConfig,
  subscriptionStatus,
  onStartCheckout,
  onRefreshSubscription,
  onSkipPaywall,
  strokeType,
  dominantHand: studioDominantHand,
  onChangeStrokeType,
  onChangeDominantHand,
  onUploadVideoFile,
  webcamStream,
  isRecordingWebcam,
  recordingCountdown,
  onToggleWebcam,
  onStartWebcamRecording,
  isProcessingPose,
  progressPct,
  poseError,
}) => {
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const webcamPreviewRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (webcamPreviewRef.current && webcamStream) {
      webcamPreviewRef.current.srcObject = webcamStream;
      webcamPreviewRef.current.play().catch(() => undefined);
    }
  }, [webcamStream]);

  // If starting on 'questions' for a brand-new user (not editing), start at Cal AI's signature 'welcome' hook screen
  const resolveInitialStage = (): GateStage => {
    if (initialStage === 'questions' && !isEditMode && !initialProfile) {
      return 'welcome';
    }
    return initialStage;
  };

  const [stage, setStage] = useState<GateStage>(resolveInitialStage);
  const [flowPos, setFlowPos] = useState(0); // index in FLOW_NODES
  const [validationError, setValidationError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAccount, setIsSubmittingAccount] = useState(false);

  // Paywall state
  const [selectedPlan, setSelectedPlan] = useState<PolarPlanTier>('annual');
  const [pendingCheckoutUrl, setPendingCheckoutUrl] = useState<string | null>(null);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  // Cal AI "Setting up your custom plan" animated progress (0..100)
  const [planBuildPct, setPlanBuildPct] = useState(0);

  // Sync stage when parent pushes directly to 'upload', 'paywall', or 'account'
  useEffect(() => {
    if (initialStage === 'upload') {
      setStage('upload');
    } else if (initialStage === 'paywall') {
      setStage('paywall');
    } else if (initialStage === 'account') {
      setStage('account');
    }
  }, [initialStage]);

  // Animate the Cal AI plan builder screen when entering 'building'
  useEffect(() => {
    if (stage !== 'building') return;
    setPlanBuildPct(0);
    const start = Date.now();
    const durationMs = 2400;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setPlanBuildPct(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(() => setStage('plan_ready'), 250);
      }
    }, 45);

    return () => window.clearInterval(timer);
  }, [stage]);

  // All 21 question states
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [age, setAge] = useState(initialProfile?.age ?? '');
  const [gender, setGender] = useState<PlayerProfile['gender'] | ''>(
    initialProfile?.gender ?? '',
  );
  const [courtSurface, setCourtSurface] = useState<CourtSurface | ''>(
    initialProfile?.courtSurface ?? '',
  );
  const [referralSource, setReferralSource] = useState(initialProfile?.referralSource ?? '');
  const [playingDuration, setPlayingDuration] = useState(initialProfile?.playingDuration ?? '');
  const [skillLevel, setSkillLevel] = useState(initialProfile?.skillLevel ?? '');
  const [playFrequency, setPlayFrequency] = useState(initialProfile?.playFrequency ?? '');
  const [competitionLevel, setCompetitionLevel] = useState(initialProfile?.competitionLevel ?? '');
  const [mainGoal, setMainGoal] = useState(initialProfile?.mainGoal ?? '');
  const [improveFocus, setImproveFocus] = useState(initialProfile?.improveFocus ?? '');
  const [targetAchievement, setTargetAchievement] = useState(
    initialProfile?.targetAchievement ?? '',
  );
  const [dominantHand, setDominantHand] = useState<DominantHand | ''>(
    initialProfile?.dominantHand ?? '',
  );
  const [backhandStyle, setBackhandStyle] = useState<BackhandStyle | ''>(
    initialProfile?.backhandStyle ?? '',
  );
  const [playingStyle, setPlayingStyle] = useState(initialProfile?.playingStyle ?? '');
  const [biggestWeakness, setBiggestWeakness] = useState(initialProfile?.biggestWeakness ?? '');
  const [trainingDaysPerWeek, setTrainingDaysPerWeek] = useState(
    initialProfile?.trainingDaysPerWeek ?? '',
  );
  const [injuries, setInjuries] = useState<string[]>(
    initialProfile?.injuries?.length ? initialProfile.injuries : ['No injuries'],
  );
  const [injuryOtherNote, setInjuryOtherNote] = useState(initialProfile?.injuryOtherNote ?? '');
  const [practiceLocation, setPracticeLocation] = useState(initialProfile?.practiceLocation ?? '');
  const [equipment, setEquipment] = useState<string[]>(
    initialProfile?.equipment?.length
      ? initialProfile.equipment
      : ['Tennis racket and balls'],
  );
  const [sessionDuration, setSessionDuration] = useState(initialProfile?.sessionDuration ?? '');

  const buildProfile = (): PlayerProfile => ({
    name: name.trim(),
    age: age.trim(),
    gender: (gender || 'Prefer not to say') as PlayerProfile['gender'],
    courtSurface: (courtSurface || 'Hard') as CourtSurface,
    referralSource: referralSource || 'Other',
    playingDuration: playingDuration || '6 months – 2 years',
    skillLevel: skillLevel || 'Intermediate',
    playFrequency: playFrequency || '2–3 times a week',
    competitionLevel: competitionLevel || 'Never',
    mainGoal: mainGoal || 'Improve my technique',
    improveFocus: improveFocus || 'Forehand',
    targetAchievement: targetAchievement || 'Reach an advanced level',
    dominantHand: (dominantHand || 'right') as DominantHand,
    backhandStyle: (backhandStyle || 'two-handed') as BackhandStyle,
    playingStyle: playingStyle || 'Aggressive baseline player',
    biggestWeakness: biggestWeakness || 'Forehand consistency',
    trainingDaysPerWeek: trainingDaysPerWeek || '3 days',
    injuries: injuries.length ? injuries : ['No injuries'],
    injuryOtherNote: injuries.includes('Other') ? injuryOtherNote.trim() : undefined,
    practiceLocation: practiceLocation || 'Public tennis court',
    equipment: equipment.length ? equipment : ['Tennis racket and balls'],
    sessionDuration: sessionDuration || '45 minutes',
    completedAt: new Date().toISOString(),
  });

  const currentNode = FLOW_NODES[flowPos];

  const handlePlanReadyContinue = async () => {
    const profile = buildProfile();
    if (currentUser) {
      setIsSubmittingAccount(true);
      setAuthError(null);
      try {
        await onSaveProfile(profile, currentUser);
        if (!isEditMode) {
          setStage(subscriptionStatus?.isPro ? 'upload' : 'paywall');
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to save profile.');
      } finally {
        setIsSubmittingAccount(false);
      }
      return;
    }
    setStage('account');
  };

  const advanceFlow = () => {
    setValidationError(null);

    if (currentNode.kind === 'question') {
      const q = currentNode.qIdx;
      if (q === 0 && !name.trim()) {
        setValidationError('Please enter your first name to continue.');
        return;
      }
      if (q === 1) {
        const parsedAge = Number(age);
        if (!age.trim() || !Number.isFinite(parsedAge) || parsedAge < 5 || parsedAge > 99) {
          setValidationError('Please enter a valid age between 5 and 99.');
          return;
        }
      }
      if (q === 2 && !gender) return setValidationError('Please select an option to continue.');
      if (q === 3 && !courtSurface) return setValidationError('Please choose your court surface.');
      if (q === 4 && !referralSource) return setValidationError('Please select how you heard about us.');
      if (q === 5 && !playingDuration) return setValidationError('Please select how long you have played.');
      if (q === 6 && !skillLevel) return setValidationError('Please select your tennis level.');
      if (q === 7 && !playFrequency) return setValidationError('Please select how often you play.');
      if (q === 8 && !competitionLevel) return setValidationError('Please select your competition background.');
      if (q === 9 && !mainGoal) return setValidationError('Please choose your primary goal.');
      if (q === 10 && !improveFocus) return setValidationError('Please select what you want to improve.');
      if (q === 11 && !targetAchievement) return setValidationError('Please select your target achievement.');
      if (q === 12 && !dominantHand) return setValidationError('Please select your playing hand.');
      if (q === 13 && !backhandStyle) return setValidationError('Please select your backhand technique.');
      if (q === 14 && !playingStyle) return setValidationError('Please select your playing style.');
      if (q === 15 && !biggestWeakness) return setValidationError('Please choose your biggest weakness.');
      if (q === 16 && !trainingDaysPerWeek) return setValidationError('Please select training days per week.');
      if (q === 18 && !practiceLocation) return setValidationError('Please select where you practice.');
      if (q === 20 && !sessionDuration) return setValidationError('Please select your session duration.');

      trackEvent('onboarding_question_answered', { questionNumber: q + 1 });
    }

    if (flowPos < FLOW_NODES.length - 1) {
      setFlowPos((p) => p + 1);
    } else {
      trackEvent('onboarding_questions_completed', {
        courtSurface: courtSurface || 'Hard',
        skillLevel: skillLevel || 'Intermediate',
        improveFocus: improveFocus || 'Forehand',
      });
      setStage('building');
    }
  };

  const selectAndAdvance = (setter: () => void) => {
    setter();
    setValidationError(null);
    if (currentNode.kind === 'question') {
      trackEvent('onboarding_question_answered', { questionNumber: currentNode.qIdx + 1 });
    }
    window.setTimeout(() => {
      if (flowPos < FLOW_NODES.length - 1) {
        setFlowPos((p) => p + 1);
      } else {
        setStage('building');
      }
    }, 170);
  };

  const handleBack = () => {
    setValidationError(null);
    if (stage === 'paywall') {
      setStage('plan_ready');
      return;
    }
    if (stage === 'account') {
      setStage('plan_ready');
      return;
    }
    if (stage === 'plan_ready') {
      setStage('questions');
      setFlowPos(FLOW_NODES.length - 1);
      return;
    }
    if (stage === 'questions') {
      if (flowPos > 0) {
        setFlowPos((p) => p - 1);
      } else if (!isEditMode && !initialProfile) {
        setStage('welcome');
      }
    }
  };

  const toggleInjury = (item: string) => {
    if (item === 'No injuries') {
      setInjuries(['No injuries']);
      return;
    }
    setInjuries((prev) => {
      const filtered = prev.filter((x) => x !== 'No injuries');
      const next = filtered.includes(item)
        ? filtered.filter((x) => x !== item)
        : [...filtered, item];
      return next.length === 0 ? ['No injuries'] : next;
    });
  };

  const toggleEquipment = (item: string) => {
    if (item === 'No additional equipment') {
      setEquipment(['No additional equipment']);
      return;
    }
    setEquipment((prev) => {
      const filtered = prev.filter((x) => x !== 'No additional equipment');
      const next = filtered.includes(item)
        ? filtered.filter((x) => x !== item)
        : [...filtered, item];
      return next.length === 0 ? ['No additional equipment'] : next;
    });
  };

  const handleAccountSignIn = async () => {
    setAuthError(null);
    setIsSubmittingAccount(true);
    try {
      onAccountCreated?.();
      const signedInUser = await onSignInGoogle();
      const profile = buildProfile();
      await onSaveProfile(profile, signedInUser);
      trackEvent('account_created', { provider: 'google' });
      setStage('paywall');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow the Google popup and try again.',
      );
    } finally {
      setIsSubmittingAccount(false);
    }
  };

  const handleStartPaywallCheckout = async () => {
    if (!onStartCheckout) return;
    setBillingError(null);
    setIsStartingCheckout(true);
    try {
      const result = await onStartCheckout(selectedPlan);
      setPendingCheckoutUrl(result.checkoutUrl);
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : 'Unable to start Polar checkout right now.',
      );
    } finally {
      setIsStartingCheckout(false);
    }
  };

  const handleVerifyPaywallStatus = async () => {
    if (!onRefreshSubscription) return;
    setBillingError(null);
    setIsCheckingStatus(true);
    try {
      const updated = await onRefreshSubscription();
      if (updated?.isPro) {
        setStage('upload');
      } else {
        setBillingError(
          'Subscription is not active yet. Complete payment in the Polar tab and tap Check Status again.',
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

  const handleContinueFree = () => {
    trackEvent('paywall_skipped_free');
    onSkipPaywall?.();
    setStage('upload');
  };

  const handleExistingSignIn = async () => {
    setAuthError(null);
    try {
      await onSignInGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in right now. Please try again.');
    }
  };

  // Calculate overall progress % across the Cal AI funnel
  const progressValue =
    stage === 'welcome'
      ? 4
      : stage === 'questions'
        ? Math.round(((flowPos + 1) / (FLOW_NODES.length + 3)) * 100)
        : stage === 'building' || stage === 'plan_ready'
          ? 90
          : stage === 'account'
            ? 94
            : stage === 'paywall'
              ? 97
              : 100;

  const canGoBack =
    stage === 'questions'
      ? flowPos > 0 || (!isEditMode && !initialProfile)
      : stage === 'plan_ready' || stage === 'account' || stage === 'paywall';

  const buildChecklistItems = [
    {
      label: `Tuning footwork targets for ${courtSurface || 'Hard'} Court`,
      threshold: 25,
    },
    {
      label: `Calibrating ${improveFocus || 'Forehand'} contact & load angles`,
      threshold: 55,
    },
    {
      label: `Structuring ${trainingDaysPerWeek || '3 days'} · ${sessionDuration || '45 minutes'} drills`,
      threshold: 80,
    },
    {
      label: 'Applying joint-safe biomechanical constraints',
      threshold: 95,
    },
  ];

  // Court-specific pro target angle range preview on Plan Ready
  const kneeTarget = courtSurface === 'Grass' ? '110°–128°' : '115°–135°';
  const shoulderTarget = courtSurface === 'Clay' ? '85°–110°' : '80°–105°';

  return (
    <div className="min-h-screen bg-white sm:bg-slate-50 text-slate-950 flex flex-col">
      {/* Cal AI Signature Onboarding Top Bar: Circular Back + Slim Progress + Sign In / Cancel */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-100">
        <div className="max-w-[560px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-[40px] shrink-0">
            {canGoBack ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            ) : (
              <span className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap">
                mytennispal
              </span>
            )}
          </div>

          {/* Smooth Cal AI Linear Progress Bar */}
          <div className="flex-1 max-w-[260px]">
            {stage !== 'welcome' && (
              <div
                className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={progressValue}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-slate-950 rounded-full transition-all duration-300"
                  style={{ width: `${progressValue}%` }}
                />
              </div>
            )}
          </div>

          <div className="shrink-0">
            {isEditMode && onCancelEdit ? (
              <button
                type="button"
                onClick={onCancelEdit}
                className="text-xs font-semibold text-slate-600 hover:text-slate-950 whitespace-nowrap"
              >
                Cancel
              </button>
            ) : !currentUser ? (
              <button
                type="button"
                onClick={handleExistingSignIn}
                className="text-xs font-semibold text-slate-700 hover:text-slate-950 whitespace-nowrap"
              >
                Sign in
              </button>
            ) : (
              <span className="text-[11px] font-medium text-slate-400 truncate max-w-[90px] inline-block">
                {currentUser.email?.split('@')[0]}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Centered Cal AI Funnel Container */}
      <main className="flex-1 flex flex-col justify-between max-w-[520px] w-full mx-auto px-5 pt-6 pb-8">
        {/* STAGE 0: CAL AI WELCOME HOOK */}
        {stage === 'welcome' && (
          <div className="flex-1 flex flex-col justify-between gap-8">
            <div className="space-y-6 pt-2">
              <div className="space-y-3">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 leading-[1.12] text-balance">
                  Tennis coaching made simple
                </h1>
                <p className="text-base text-slate-500 leading-relaxed">
                  Upload any swing clip to measure 33 body landmarks against tour targets and get
                  one clear fix before your next session.
                </p>
              </div>

              {/* Minimalist Cal-AI style visual telemetry card */}
              <div className="bg-slate-950 text-white rounded-3xl p-6 space-y-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>33-Point Pose Analysis</span>
                  <span className="font-mono tabular-nums text-lime-400">In Range</span>
                </div>

                {/* Stylized clean SVG court & kinematic arc diagram */}
                <svg
                  viewBox="0 0 360 130"
                  className="w-full h-auto"
                  aria-label="Tennis stroke pose angle preview"
                >
                  <rect x="0" y="0" width="360" height="130" rx="16" fill="#0F172A" />
                  <line x1="28" y1="105" x2="332" y2="105" stroke="#1E293B" strokeWidth="1.5" />
                  <line x1="28" y1="25" x2="332" y2="25" stroke="#1E293B" strokeWidth="1" />
                  {/* Kinematic swing curve */}
                  <path
                    d="M 48 92 C 115 90, 145 34, 215 36 C 268 38, 295 72, 318 64"
                    fill="none"
                    stroke="#A3E635"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Joint landmark nodes */}
                  <circle cx="152" cy="56" r="5" fill="#FFFFFF" />
                  <circle cx="215" cy="36" r="6" fill="#A3E635" />
                  <circle cx="278" cy="58" r="5" fill="#38BDF8" />
                  <text x="195" y="22" fill="#E2E8F0" fontSize="10" fontFamily="monospace">
                    Contact 158°
                  </text>
                  <text x="108" y="84" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                    Knee 124°
                  </text>
                </svg>

                <div className="grid grid-cols-3 gap-3 pt-1 border-t border-slate-800/80">
                  <div>
                    <div className="text-[11px] text-slate-400">Knee Load</div>
                    <div className="font-mono tabular-nums text-lg font-semibold mt-0.5">124°</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Shoulder Turn</div>
                    <div className="font-mono tabular-nums text-lg font-semibold mt-0.5">92°</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Elbow Ext.</div>
                    <div className="font-mono tabular-nums text-lg font-semibold mt-0.5">158°</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  trackEvent('onboarding_started');
                  setStage('questions');
                }}
                className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleExistingSignIn}
                className="w-full py-2.5 text-xs font-medium text-slate-500 hover:text-slate-950 transition-colors"
              >
                Already have an account? Sign in
              </button>
              {authError && (
                <div
                  role="alert"
                  className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl text-center"
                >
                  {authError}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 1: ONE-BY-ONE QUESTIONS + CAL AI PROOF INTERSTITIALS */}
        {stage === 'questions' && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            {currentNode.kind === 'question' ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-400 font-mono tabular-nums">
                    {currentNode.qIdx + 1} / {TOTAL_QUESTIONS}
                  </div>

                  {currentNode.qIdx === 0 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        What is your first name?
                      </h1>
                      <p className="text-sm text-slate-500">
                        Your AI coach uses this to personalize every stroke breakdown.
                      </p>
                      <div className="pt-4">
                        <input
                          type="text"
                          autoFocus
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            setValidationError(null);
                          }}
                          onKeyDown={(e) => e.key === 'Enter' && advanceFlow()}
                          placeholder="e.g., Alex"
                          maxLength={80}
                          className="w-full px-4 py-4 text-lg font-medium text-slate-950 bg-slate-100/80 border border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-slate-950"
                        />
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 1 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How old are you?
                      </h1>
                      <p className="text-sm text-slate-500">
                        Used to calibrate load intensity and recovery pacing.
                      </p>
                      <div className="pt-4">
                        <input
                          type="number"
                          autoFocus
                          min={5}
                          max={99}
                          value={age}
                          onChange={(e) => {
                            setAge(e.target.value);
                            setValidationError(null);
                          }}
                          onKeyDown={(e) => e.key === 'Enter' && advanceFlow()}
                          placeholder="26"
                          className="w-full px-4 py-4 text-2xl font-mono tabular-nums font-bold text-center text-slate-950 bg-slate-100/80 border border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-slate-950"
                        />
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 2 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Choose your gender
                      </h1>
                      <p className="text-sm text-slate-500">
                        Helps tailor biomechanical baselines to your frame.
                      </p>
                      <div className="space-y-2.5 pt-4">
                        {GENDER_OPTIONS.map((g) => (
                          <CalChoiceTile
                            key={g}
                            label={g}
                            selected={gender === g}
                            onClick={() => selectAndAdvance(() => setGender(g))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 3 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Which court surface do you mostly play on?
                      </h1>
                      <p className="text-sm text-slate-500">
                        Bounce height and contact timing shift significantly by surface.
                      </p>
                      <div className="space-y-2.5 pt-4">
                        {COURT_OPTIONS.map((c) => (
                          <CalChoiceTile
                            key={c.value}
                            label={c.label}
                            sub={c.sub}
                            selected={courtSurface === c.value}
                            onClick={() => selectAndAdvance(() => setCourtSurface(c.value))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 4 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Where did you hear about us?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {REFERRAL_OPTIONS.map((r) => (
                          <CalChoiceTile
                            key={r}
                            label={r}
                            selected={referralSource === r}
                            onClick={() => selectAndAdvance(() => setReferralSource(r))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 5 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How long have you been playing tennis?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {DURATION_OPTIONS.map((d) => (
                          <CalChoiceTile
                            key={d}
                            label={d}
                            selected={playingDuration === d}
                            onClick={() => selectAndAdvance(() => setPlayingDuration(d))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 6 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How would you describe your current tennis level?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {LEVEL_OPTIONS.map((l) => (
                          <CalChoiceTile
                            key={l}
                            label={l}
                            selected={skillLevel === l}
                            onClick={() => selectAndAdvance(() => setSkillLevel(l))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 7 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How often do you currently play tennis?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {FREQUENCY_OPTIONS.map((f) => (
                          <CalChoiceTile
                            key={f}
                            label={f}
                            selected={playFrequency === f}
                            onClick={() => selectAndAdvance(() => setPlayFrequency(f))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 8 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Have you ever played in an official tennis competition?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {COMPETITION_OPTIONS.map((c) => (
                          <CalChoiceTile
                            key={c}
                            label={c}
                            selected={competitionLevel === c}
                            onClick={() => selectAndAdvance(() => setCompetitionLevel(c))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 9 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        What is your primary tennis goal?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {PRIMARY_GOAL_OPTIONS.map((g) => (
                          <CalChoiceTile
                            key={g}
                            label={g}
                            selected={mainGoal === g}
                            onClick={() => selectAndAdvance(() => setMainGoal(g))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 10 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        What would you most like to improve?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {IMPROVE_FOCUS_OPTIONS.map((item) => (
                          <CalChoiceTile
                            key={item}
                            label={item}
                            selected={improveFocus === item}
                            onClick={() => selectAndAdvance(() => setImproveFocus(item))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 11 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        What is your target achievement?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {TARGET_ACHIEVEMENT_OPTIONS.map((t) => (
                          <CalChoiceTile
                            key={t}
                            label={t}
                            selected={targetAchievement === t}
                            onClick={() => selectAndAdvance(() => setTargetAchievement(t))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 12 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Which hand do you use to play tennis?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        <CalChoiceTile
                          label="Right-handed"
                          selected={dominantHand === 'right'}
                          onClick={() => selectAndAdvance(() => setDominantHand('right'))}
                        />
                        <CalChoiceTile
                          label="Left-handed"
                          selected={dominantHand === 'left'}
                          onClick={() => selectAndAdvance(() => setDominantHand('left'))}
                        />
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 13 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        What is your preferred backhand technique?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {BACKHAND_OPTIONS.map((b) => (
                          <CalChoiceTile
                            key={b.value}
                            label={b.label}
                            selected={backhandStyle === b.value}
                            onClick={() => selectAndAdvance(() => setBackhandStyle(b.value))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 14 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How would you describe your playing style?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {STYLE_OPTIONS.map((s) => (
                          <CalChoiceTile
                            key={s}
                            label={s}
                            selected={playingStyle === s}
                            onClick={() => selectAndAdvance(() => setPlayingStyle(s))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 15 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Which part of your game is currently your biggest weakness?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {WEAKNESS_OPTIONS.map((w) => (
                          <CalChoiceTile
                            key={w}
                            label={w}
                            selected={biggestWeakness === w}
                            onClick={() => selectAndAdvance(() => setBiggestWeakness(w))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 16 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How many days per week can you dedicate to training?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {TRAINING_DAYS_OPTIONS.map((d) => (
                          <CalChoiceTile
                            key={d}
                            label={d}
                            selected={trainingDaysPerWeek === d}
                            onClick={() => selectAndAdvance(() => setTrainingDaysPerWeek(d))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 17 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Do you have any current injuries or physical limitations?
                      </h1>
                      <p className="text-sm text-slate-500">
                        Select all that apply so every drill stays joint-safe.
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 pt-4">
                        {INJURY_OPTIONS.map((inj) => (
                          <CalChoiceTile
                            key={inj}
                            label={inj}
                            selected={injuries.includes(inj)}
                            onClick={() => toggleInjury(inj)}
                          />
                        ))}
                      </div>
                      {injuries.includes('Other') && (
                        <input
                          type="text"
                          value={injuryOtherNote}
                          onChange={(e) => setInjuryOtherNote(e.target.value)}
                          placeholder="Briefly describe any physical limitation..."
                          maxLength={240}
                          className="mt-3 w-full px-4 py-3 text-sm text-slate-950 bg-slate-100 rounded-2xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-slate-950"
                        />
                      )}
                    </>
                  )}

                  {currentNode.qIdx === 18 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        Where do you usually practice tennis?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {PRACTICE_LOCATION_OPTIONS.map((loc) => (
                          <CalChoiceTile
                            key={loc}
                            label={loc}
                            selected={practiceLocation === loc}
                            onClick={() => selectAndAdvance(() => setPracticeLocation(loc))}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 19 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        What training equipment do you have access to?
                      </h1>
                      <p className="text-sm text-slate-500">Select all that apply.</p>
                      <div className="space-y-2.5 pt-4">
                        {EQUIPMENT_OPTIONS.map((eq) => (
                          <CalChoiceTile
                            key={eq}
                            label={eq}
                            selected={equipment.includes(eq)}
                            onClick={() => toggleEquipment(eq)}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {currentNode.qIdx === 20 && (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                        How much time can you dedicate to each training session?
                      </h1>
                      <div className="space-y-2.5 pt-4">
                        {SESSION_TIME_OPTIONS.map((t) => (
                          <CalChoiceTile
                            key={t}
                            label={t}
                            selected={sessionDuration === t}
                            onClick={() => selectAndAdvance(() => setSessionDuration(t))}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : currentNode.id === 'curve' ? (
              /* CAL AI INTERSTITIAL #1: LONG-TERM RESULTS CURVE */
              <div className="space-y-6 pt-2">
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                    mytennispal builds lasting stroke consistency
                  </h1>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Video pose tracking turns guesswork on {courtSurface || 'Hard'} Court into one
                    measurable correction at a time.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-4">
                  <div className="text-xs font-semibold text-slate-900">
                    Contact Consistency Over 12 Weeks
                  </div>
                  <svg
                    viewBox="0 0 360 170"
                    className="w-full h-auto"
                    aria-label="Stroke consistency progression comparison"
                  >
                    <line x1="24" y1="138" x2="340" y2="138" stroke="#CBD5E1" strokeWidth="1" />
                    <line x1="24" y1="84" x2="340" y2="84" stroke="#E2E8F0" strokeDasharray="4 4" />
                    <line x1="24" y1="30" x2="340" y2="30" stroke="#E2E8F0" strokeDasharray="4 4" />

                    {/* Unstructured practice */}
                    <path
                      d="M 28 118 C 90 112, 160 124, 220 108 C 270 98, 305 112, 336 104"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="2.5"
                      strokeDasharray="5 4"
                    />

                    {/* mytennispal guided progress */}
                    <path
                      d="M 28 118 C 100 105, 165 78, 225 56 C 275 40, 308 32, 336 28"
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <circle cx="28" cy="118" r="5" fill="#0F172A" />
                    <circle cx="336" cy="28" r="5.5" fill="#1D4ED8" />

                    <text x="24" y="156" fill="#64748B" fontSize="10">
                      Week 1
                    </text>
                    <text x="298" y="156" fill="#64748B" fontSize="10">
                      Week 12
                    </text>
                  </svg>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200">
                    <span className="font-semibold text-slate-950">With mytennispal</span>
                    <span className="text-slate-500">Without feedback</span>
                  </div>
                </div>
              </div>
            ) : (
              /* CAL AI INTERSTITIAL #2: 2X IMPROVEMENT BENCHMARK */
              <div className="space-y-6 pt-2">
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                    Improve your {improveFocus?.toLowerCase() || 'stroke'} 2× faster than guessing alone
                  </h1>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Side-by-side Before & Retest comparisons confirm whether your cue actually changed
                    knee load and contact geometry.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 grid grid-cols-2 gap-4 items-end">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center space-y-3">
                    <div className="text-xs font-medium text-slate-500">Without mytennispal</div>
                    <div className="h-24 flex items-end justify-center">
                      <div className="w-16 h-10 bg-slate-200 rounded-t-xl" />
                    </div>
                    <div className="font-mono tabular-nums text-sm font-semibold text-slate-700">
                      20%
                    </div>
                  </div>

                  <div className="bg-slate-950 text-white rounded-2xl p-4 text-center space-y-3">
                    <div className="text-xs font-medium text-slate-300">With mytennispal</div>
                    <div className="h-24 flex items-end justify-center">
                      <div className="w-16 h-22 bg-blue-600 rounded-t-xl" />
                    </div>
                    <div className="font-mono tabular-nums text-sm font-semibold text-white">
                      2×
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-4">
              {validationError && (
                <div
                  role="alert"
                  className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl"
                >
                  {validationError}
                </div>
              )}

              <button
                type="button"
                onClick={advanceFlow}
                className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <span>Continue</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: CAL AI "SETTING UP YOUR CUSTOM PLAN..." LOADER */}
        {stage === 'building' && (
          <div className="flex-1 flex flex-col justify-center items-center text-center space-y-8 py-8">
            <div className="space-y-3">
              <div className="font-mono tabular-nums text-5xl font-bold tracking-tight text-slate-950">
                {planBuildPct}%
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
                We&apos;re setting everything up for you
              </h1>
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-slate-950 transition-all duration-100"
                style={{ width: `${planBuildPct}%` }}
              />
            </div>

            <div className="w-full bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-3 text-left">
              <div className="text-xs font-semibold text-slate-900 pb-1">
                Custom Coaching Recommendation
              </div>
              {buildChecklistItems.map((item) => {
                const done = planBuildPct >= item.threshold;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center justify-between gap-3 text-xs transition-opacity ${
                      done ? 'text-slate-950 font-medium' : 'text-slate-400'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        done ? 'bg-slate-950 text-white' : 'bg-slate-200 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 3: CAL AI "YOUR CUSTOM PLAN IS READY!" REVEAL */}
        {stage === 'plan_ready' && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-6 pt-2">
              <div className="space-y-2 text-center">
                <div className="w-10 h-10 rounded-full bg-slate-950 text-white flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" aria-hidden="true" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                  {name ? `${name}, your custom plan is ready` : 'Your custom plan is ready'}
                </h1>
                <p className="text-sm text-slate-500">
                  Built for {courtSurface || 'Hard'} Court · {skillLevel || 'Intermediate'} level
                </p>
              </div>

              {/* Cal AI Daily/Weekly Recommendation Grid */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="text-xs font-semibold text-slate-900">Your Coaching Targets</span>
                  <span className="text-xs font-medium text-blue-700">
                    {improveFocus || 'Forehand'} Priority
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                    <div className="text-[11px] text-slate-500">Knee Load Target</div>
                    <div className="font-mono tabular-nums text-lg font-bold text-slate-950 mt-1">
                      {kneeTarget}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                    <div className="text-[11px] text-slate-500">Shoulder Coil</div>
                    <div className="font-mono tabular-nums text-lg font-bold text-slate-950 mt-1">
                      {shoulderTarget}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                    <div className="text-[11px] text-slate-500">Weekly Cadence</div>
                    <div className="text-sm font-semibold text-slate-950 mt-1">
                      {trainingDaysPerWeek || '3 days'}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                    <div className="text-[11px] text-slate-500">Session Length</div>
                    <div className="text-sm font-semibold text-slate-950 mt-1">
                      {sessionDuration || '45 minutes'}
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-xs space-y-1">
                  <div className="text-slate-500">Primary Fix Queue</div>
                  <div className="font-medium text-slate-900">
                    {biggestWeakness || 'Forehand consistency'} ·{' '}
                    {dominantHand === 'left' ? 'Left-handed' : 'Right-handed'} ({backhandStyle || 'two-handed'})
                  </div>
                </div>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={isSubmittingAccount}
              onClick={handlePlanReadyContinue}
              className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <span>
                {isSubmittingAccount
                  ? 'Saving Plan...'
                  : currentUser
                    ? isEditMode
                      ? 'Save Updated Plan'
                      : 'Continue to Video Upload'
                    : "Let's Get Started"}
              </span>
              {!isSubmittingAccount && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        )}

        {/* STAGE 4: MANDATORY ACCOUNT CREATION */}
        {stage === 'account' && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-6 pt-4">
              <div className="space-y-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  Save your progress
                </h1>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Create your mytennispal account so your {courtSurface || 'Hard'} Court coaching
                  plan and stroke history stay saved across sessions.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Player</span>
                  <span className="font-semibold text-slate-950">{name || 'Player'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Level</span>
                  <span className="font-semibold text-slate-950">{skillLevel || 'Intermediate'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Focus</span>
                  <span className="font-semibold text-slate-950">{improveFocus || 'Forehand'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Schedule</span>
                  <span className="font-semibold text-slate-950">
                    {trainingDaysPerWeek || '3 days'} · {sessionDuration || '45 minutes'}
                  </span>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-2xl"
                >
                  {authError}
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4">
              <button
                type="button"
                disabled={isSubmittingAccount}
                onClick={handleAccountSignIn}
                className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <span>
                  {isSubmittingAccount ? 'Creating Account...' : 'Continue with Google'}
                </span>
                {!isSubmittingAccount && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 4B: POLAR.SH PRO MEMBERSHIP PAYWALL */}
        {stage === 'paywall' && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-5 pt-2">
              <div className="space-y-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                  Unlock mytennispal Pro
                </h1>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Unlimited 33-point stroke diagnostics, AI priority cues, and Before & Retest
                  progress tracking powered securely by Polar.
                </p>
              </div>

              {subscriptionStatus?.isPro ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>mytennispal Pro Active</span>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Your membership is verified. Continue to upload your first tennis video.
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
                      'Instant self-serve billing via Polar Customer Portal',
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
                  <div className="text-xs font-semibold text-blue-950">
                    Polar Checkout Session Ready
                  </div>
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Complete payment securely in Polar&apos;s hosted checkout tab, then return here to
                    verify your Pro membership.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={pendingCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-full transition-colors"
                    >
                      <span>Open Polar Checkout</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      disabled={isCheckingStatus}
                      onClick={handleVerifyPaywallStatus}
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
                <button
                  type="button"
                  onClick={() => setStage('upload')}
                  className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <span>Continue to Video Upload</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isStartingCheckout}
                    onClick={handleStartPaywallCheckout}
                    className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isStartingCheckout
                        ? 'Preparing Polar Checkout...'
                        : `Start ${selectedPlan === 'annual' ? 'Annual' : 'Monthly'} Pro with Polar`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleContinueFree}
                    className="w-full py-2.5 text-xs font-medium text-slate-500 hover:text-slate-950 transition-colors"
                  >
                    Continue with Free Basic
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* STAGE 5: MANDATORY FIRST VIDEO UPLOAD */}
        {stage === 'upload' && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onUploadVideoFile(file);
              }}
              className="hidden"
              aria-hidden="true"
            />

            <div className="space-y-5 pt-2">
              <div className="space-y-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  Upload your first tennis video
                </h1>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Drop a 2–10 second clip of your swing (MP4, MOV, or WebM) to track 33 body
                  landmarks and unlock your coaching studio.
                </p>
              </div>

              {/* Pre-filled Stroke & Hand selector */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['forehand', 'backhand', 'serve', 'volley'] as StrokeType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      disabled={isProcessingPose}
                      onClick={() => onChangeStrokeType(type)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                        strokeType === type
                          ? 'bg-slate-950 text-white'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['right', 'left'] as DominantHand[]).map((hand) => (
                    <button
                      key={hand}
                      type="button"
                      disabled={isProcessingPose}
                      onClick={() => onChangeDominantHand(hand)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                        studioDominantHand === hand
                          ? 'bg-slate-950 text-white'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {hand === 'right' ? 'Right' : 'Left'}
                    </button>
                  ))}
                </div>
              </div>

              {webcamStream && (
                <div className="relative bg-slate-950 rounded-3xl overflow-hidden aspect-video">
                  <video
                    ref={webcamPreviewRef}
                    muted
                    playsInline
                    className="w-full h-full object-contain"
                  />
                  {isRecordingWebcam && (
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-mono tabular-nums">
                      Recording · {recordingCountdown}s
                    </div>
                  )}
                </div>
              )}

              {isProcessingPose ? (
                <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 text-center space-y-4">
                  <div className="font-mono tabular-nums text-3xl font-bold text-slate-950">
                    {progressPct}%
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-950 transition-all duration-150"
                      style={{ width: `${Math.max(8, progressPct)}%` }}
                    />
                  </div>
                  <div className="text-xs font-medium text-slate-600">
                    Tracking 33 body landmarks across your swing...
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) onUploadVideoFile(file);
                  }}
                  className="border-2 border-dashed border-slate-300 hover:border-slate-950 bg-slate-50/70 rounded-3xl p-8 text-center space-y-4 transition-colors"
                >
                  <div className="w-12 h-12 rounded-2xl bg-slate-950 text-white flex items-center justify-center mx-auto">
                    <Video className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-slate-950">
                      Drop your tennis clip here
                    </div>
                    <div className="text-xs text-slate-500">
                      Side or rear court angle · Runs privately in your browser
                    </div>
                  </div>
                </div>
              )}

              {poseError && (
                <div
                  role="alert"
                  className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-2xl"
                >
                  {poseError}
                </div>
              )}
            </div>

            {!isProcessingPose && (
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="w-full h-13 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Upload Tennis Video</span>
                </button>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onToggleWebcam}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-950 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{webcamStream ? 'Close Camera' : 'Or record with webcam'}</span>
                  </button>

                  {webcamStream && (
                    <button
                      type="button"
                      onClick={onStartWebcamRecording}
                      disabled={isRecordingWebcam}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-full transition-colors"
                    >
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isRecordingWebcam
                          ? `Capturing (${recordingCountdown}s)`
                          : 'Capture 4s Swing'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
