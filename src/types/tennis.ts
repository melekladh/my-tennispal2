export type StrokeType = 'forehand' | 'backhand' | 'serve' | 'volley';
export type DominantHand = 'right' | 'left';
export type SessionPhase = 'before' | 'retest';
export type MediaKind = 'video' | 'image';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface FramePoseMetrics {
  frameIndex: number;
  timestampMs: number;
  kneeBendDeg: number;
  elbowExtensionDeg: number;
  shoulderTurnDeg: number;
  hipShoulderSepDeg: number;
  wristHeightPct: number;
  wristSpeedNorm: number; // torso-lengths per second (0 for single still image)
  landmarks: NormalizedLandmark[];
}

export interface MetricBenchmarkStatus {
  key: 'kneeBend' | 'elbowExtension' | 'shoulderTurn' | 'hipShoulderSep' | 'wristHeight' | 'wristSpeed';
  label: string;
  unit: string;
  measured: number | null;
  proRangeLabel: string;
  proMin: number;
  proMax: number;
  status: 'In Range' | 'Needs Focus' | 'Outside Target' | 'Single Frame';
  deltaText: string;
}

export interface StrokeSummaryMetrics {
  peakFrameIndex: number;
  totalFramesAnalyzed: number;
  isMultiFrame: boolean;
  minKneeBendDeg: number; // deepest knee load across clip (or frame angle for still)
  contactElbowDeg: number;
  maxShoulderTurnDeg: number;
  maxHipShoulderSepDeg: number;
  contactWristHeightPct: number;
  peakWristSpeedNorm: number | null; // null when single-frame
  benchmarks: MetricBenchmarkStatus[];
}

export interface CoachingDrill {
  title: string;
  durationOrReps: string;
  targetArea: string;
  steps: string[];
}

export interface BiomechanicalObservation {
  area: string;
  finding: string;
  impact: string;
}

export interface CoachingReport {
  headline: string;
  priorityCue: string;
  cueRationale: string;
  biomechanicalObservations: BiomechanicalObservation[];
  recommendedDrills: CoachingDrill[];
  proBenchmarkNotes: string;
  generatedAt: string;
}

export interface RetestComparisonReport {
  verdict: string;
  cueRetentionStatus: 'Improved' | 'Partial Progress' | 'Needs Repetition';
  biggestGain: string;
  nextPriorityCue: string;
  metricCommentary: string[];
  nextSessionPlan: string;
  generatedAt: string;
}

export interface StrokeSession {
  id: string;
  title: string;
  strokeType: StrokeType;
  dominantHand: DominantHand;
  phase: SessionPhase;
  mediaKind: MediaKind;
  mediaUrl: string; // Object URL or static /src/assets/images/... path
  keyframeDataUrl: string; // Snapshot with pose overlay for report / compare
  rawKeyframeDataUrl: string; // Clean frame for Gemini Vision
  createdAt: string;
  frames: FramePoseMetrics[];
  summary: StrokeSummaryMetrics;
  report?: CoachingReport;
  isBuiltInSample?: boolean;
}

export interface CoachChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type BackhandStyle = 'two-handed' | 'one-handed' | 'unknown';

export type CourtSurface = 'Hard' | 'Grass' | 'Clay' | 'Indoor / Carpet';

export interface PlayerProfile {
  // Section 1: About You & Court
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Non-binary' | 'Prefer not to say';
  courtSurface: CourtSurface;
  referralSource: string;

  // Section 2: Tennis Experience & Level
  playingDuration: string;
  skillLevel: string;
  playFrequency: string;
  competitionLevel: string;

  // Section 3: Goals & Motivation
  mainGoal: string;
  improveFocus: string;
  targetAchievement: string;

  // Section 4: Playing Style & Technical Skills
  dominantHand: DominantHand;
  backhandStyle: BackhandStyle;
  playingStyle: string;
  biggestWeakness: string;

  // Section 5: Training Schedule & Physical Readiness
  trainingDaysPerWeek: string;
  injuries: string[];
  injuryOtherNote?: string;

  // Section 6: Training Preferences & Equipment
  practiceLocation: string;
  equipment: string[];
  sessionDuration: string;

  completedAt: string;
}


