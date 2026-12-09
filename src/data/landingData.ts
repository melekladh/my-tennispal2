export const PLATFORM_URL = "https://mytennispal.tech";

export interface PromisePoint {
  index: string;
  statement: string;
  detail: string;
}

export const CORE_PROMISE_POINTS: PromisePoint[] = [
  {
    index: "01",
    statement: "Understand your performance.",
    detail: "Break down stroke mechanics, shot placement, and match patterns with clarity instead of guesswork.",
  },
  {
    index: "02",
    statement: "Identify your weaknesses.",
    detail: "Pinpoint where points are lost—from late contact points to predictable serve targets under pressure.",
  },
  {
    index: "03",
    statement: "Improve with personalized AI insights.",
    detail: "Translate every session into focused, high-impact adjustments tailored to how you play.",
  },
];

export interface FeatureItem {
  id: string;
  index: string;
  title: string;
  description: string;
  availabilityLabel: string;
  isUpcoming: boolean;
  actionLabel: string;
}

export const FEATURES_LIST: FeatureItem[] = [
  {
    id: "ai-coaching",
    index: "01",
    title: "AI Tennis Coaching",
    description: "Get personalized insights and actionable recommendations to improve your game.",
    availabilityLabel: "Available Now",
    isUpcoming: false,
    actionLabel: "Start AI coaching",
  },
  {
    id: "performance-analysis",
    index: "02",
    title: "Performance Analysis",
    description: "Understand your performance and identify the areas where you can improve.",
    availabilityLabel: "Available Now",
    isUpcoming: false,
    actionLabel: "Analyze your strokes",
  },
  {
    id: "personalized-progress",
    index: "03",
    title: "Personalized Progress",
    description: "Track your development and build a clearer picture of your tennis journey.",
    availabilityLabel: "Available Now",
    isUpcoming: false,
    actionLabel: "Track your progress",
  },
  {
    id: "smarter-training",
    index: "04",
    title: "Smarter Training",
    description: "Turn performance insights into more focused and effective training sessions.",
    availabilityLabel: "Available Now",
    isUpcoming: false,
    actionLabel: "Explore focused drills",
  },
];

export interface HowItWorksStep {
  stepNumber: string;
  title: string;
  subtitle: string;
  description: string;
}

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    stepNumber: "01",
    title: "Play",
    subtitle: "Focus on your tennis game.",
    description: "Step onto the court and play your match or training session naturally without changing your routine.",
  },
  {
    stepNumber: "02",
    title: "Analyze",
    subtitle: "Let MyTennisPal help you understand your performance.",
    description: "Review stroke mechanics, contact consistency, and court positioning patterns in structured detail.",
  },
  {
    stepNumber: "03",
    title: "Improve",
    subtitle: "Receive personalized insights to guide your next steps.",
    description: "Apply clear, prioritized coaching cues to your next practice block and close technical gaps faster.",
  },
];

export interface CourtMarker {
  x: number;
  y: number;
  type: "winner" | "deep" | "error";
  label: string;
}

export interface ShowcaseSession {
  id: "singles" | "serve" | "baseline";
  tabLabel: string;
  sessionTitle: string;
  sessionMeta: string;
  metrics: {
    label: string;
    value: string;
    delta: string;
    positive: boolean;
  }[];
  strokeBars: {
    label: string;
    score: number;
    note: string;
  }[];
  trendPoints: {
    label: string;
    value: number;
  }[];
  courtMarkers: CourtMarker[];
  aiFeedback: {
    observation: string;
    adjustment: string;
    nextDrill: string;
  };
}

export const SHOWCASE_SESSIONS: ShowcaseSession[] = [
  {
    id: "singles",
    tabLabel: "Singles Match",
    sessionTitle: "Match Performance Overview",
    sessionMeta: "Hard Court · Best of 3 Sets · Sample Session Preview",
    metrics: [
      { label: "First Serve In", value: "66%", delta: "+5% vs prev", positive: true },
      { label: "Forehand Depth", value: "74%", delta: "Inside baseline 1.4 m", positive: true },
      { label: "Rally Win (5+)", value: "58%", delta: "+9% crosscourt", positive: true },
      { label: "Backhand Errors", value: "11", delta: "7 late contact", positive: false },
    ],
    strokeBars: [
      { label: "First Serve Placement", score: 84, note: "Strong wide Deuce pattern" },
      { label: "Forehand Inside-Out", score: 79, note: "High net clearance & spin" },
      { label: "Two-Handed Backhand", score: 61, note: "Contact drifting behind hip" },
      { label: "Defensive Recovery", score: 72, note: "Consistent split-step timing" },
    ],
    trendPoints: [
      { label: "Set 1", value: 64 },
      { label: "Set 1 TB", value: 71 },
      { label: "Set 2 Early", value: 68 },
      { label: "Set 2 Mid", value: 76 },
      { label: "Set 2 Close", value: 82 },
    ],
    courtMarkers: [
      { x: 185, y: 58, type: "deep", label: "Deep Crosscourt" },
      { x: 215, y: 74, type: "winner", label: "Inside-Out Winner" },
      { x: 75, y: 65, type: "deep", label: "Deep Backhand" },
      { x: 112, y: 92, type: "winner", label: "Deuce Wide Ace" },
      { x: 52, y: 125, type: "error", label: "Short Reply" },
      { x: 205, y: 48, type: "deep", label: "Heavy Topspin" },
    ],
    aiFeedback: {
      observation:
        "Your forehand depth pushed opponents behind the baseline on 74% of neutral rallies, creating clean short balls to finish points.",
      adjustment:
        "Initiate your backhand unit turn earlier as the ball crosses the net—7 of 11 backhand misses came from late preparation on fast balls.",
      nextDrill:
        "15-minute crosscourt backhand feed drill targeting early racket set before opponent bounce.",
    },
  },
  {
    id: "serve",
    tabLabel: "Serve & Return",
    sessionTitle: "Serve & First-Ball Precision",
    sessionMeta: "Practice Block · 60 Serves & 40 Returns · Sample Session Preview",
    metrics: [
      { label: "Deuce Wide Acc.", value: "72%", delta: "+8% target box", positive: true },
      { label: "Ad T Placement", value: "61%", delta: "Consistent toss height", positive: true },
      { label: "2nd Serve Spin", value: "2,420 rpm", delta: "+180 rpm kick", positive: true },
      { label: "Return In Play", value: "78%", delta: "Deep middle bias", positive: true },
    ],
    strokeBars: [
      { label: "Toss Consistency", score: 86, note: "Minimal lateral drift" },
      { label: "Trophy Position", score: 81, note: "Balanced shoulder tilt" },
      { label: "Kick Serve Margin", score: 77, note: "Reliable clearance over net" },
      { label: "Aggressive 2nd Return", score: 65, note: "Occasional over-swing" },
    ],
    trendPoints: [
      { label: "Block 1", value: 62 },
      { label: "Block 2", value: 67 },
      { label: "Block 3", value: 73 },
      { label: "Block 4", value: 75 },
      { label: "Block 5", value: 81 },
    ],
    courtMarkers: [
      { x: 64, y: 148, type: "winner", label: "Deuce Wide Target" },
      { x: 122, y: 152, type: "deep", label: "Deuce T Target" },
      { x: 142, y: 150, type: "winner", label: "Ad T Target" },
      { x: 196, y: 146, type: "deep", label: "Ad Kick Wide" },
      { x: 130, y: 66, type: "deep", label: "Deep Return Center" },
      { x: 168, y: 162, type: "error", label: "Long Fault" },
    ],
    aiFeedback: {
      observation:
        "Your Deuce wide slice pulled targets consistently off the court, opening the open forehand corner on the very next shot.",
      adjustment:
        "On Ad-side T serves, release the ball 4 cm further into the court so your chest stays aligned through pronation.",
      nextDrill:
        "Serve-plus-one pattern: 20 Ad T serves immediately paired with an inside-in forehand target.",
    },
  },
  {
    id: "baseline",
    tabLabel: "Baseline Rally",
    sessionTitle: "Groundstroke Tempo & Footwork",
    sessionMeta: "Baseline Drill · 120 Rallies · Sample Session Preview",
    metrics: [
      { label: "Avg Rally Length", value: "8.4", delta: "Shots per point", positive: true },
      { label: "Sweet-Spot Hit", value: "81%", delta: "+6% contact zone", positive: true },
      { label: "Net Clearance", value: "1.1 m", delta: "Optimal topspin arc", positive: true },
      { label: "Short Balls Given", value: "14%", delta: "-4% vs last week", positive: true },
    ],
    strokeBars: [
      { label: "Forehand Cross Depth", score: 88, note: "Heavy arc past service line" },
      { label: "Split-Step Timing", score: 83, note: "Synced with opponent contact" },
      { label: "Backhand Line Change", score: 69, note: "Needs lower center of gravity" },
      { label: "Recovery Footwork", score: 78, note: "Quick crossover step back" },
    ],
    trendPoints: [
      { label: "Set A", value: 70 },
      { label: "Set B", value: 74 },
      { label: "Set C", value: 78 },
      { label: "Set D", value: 80 },
      { label: "Set E", value: 85 },
    ],
    courtMarkers: [
      { x: 76, y: 54, type: "deep", label: "Deep Corner BH" },
      { x: 192, y: 56, type: "deep", label: "Deep Corner FH" },
      { x: 132, y: 62, type: "deep", label: "Heavy Center Ball" },
      { x: 184, y: 84, type: "winner", label: "Down-the-Line Strike" },
      { x: 84, y: 88, type: "winner", label: "Sharp Angle Cross" },
      { x: 146, y: 128, type: "error", label: "Net Clip" },
    ],
    aiFeedback: {
      observation:
        "Split-step synchronization improved noticeably, letting you hold baseline position without retreating on fast crosscourt exchanges.",
      adjustment:
        "When redirecting down the line off the backhand, stay down through your front knee for an extra beat to keep trajectory flat and deep.",
      nextDrill:
        "3-cross / 1-line live rally progression with cone targets inside the final 1.5 meters.",
    },
  },
];
