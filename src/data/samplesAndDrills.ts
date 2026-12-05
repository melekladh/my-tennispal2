import type { CoachingDrill, DominantHand, SessionPhase, StrokeType } from '../types/tennis';

export interface SamplePreset {
  id: string;
  title: string;
  subtitle: string;
  strokeType: StrokeType;
  dominantHand: DominantHand;
  phase: SessionPhase;
  imageUrl: string;
  goalHint: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'sample-forehand-before',
    title: 'Forehand · Session A (Before)',
    subtitle: 'Baseline contact frame · Upright stance',
    strokeType: 'forehand',
    dominantHand: 'right',
    phase: 'before',
    imageUrl: '/src/assets/images/sample_forehand_contact_1795965979864.jpg',
    goalHint: 'Add topspin margin and deeper leg drive on rally balls.',
  },
  {
    id: 'sample-forehand-retest',
    title: 'Forehand · Session B (Retest)',
    subtitle: 'Retest contact frame · Loaded front knee',
    strokeType: 'forehand',
    dominantHand: 'right',
    phase: 'retest',
    imageUrl: '/src/assets/images/sample_forehand_retest_1795965980051.jpg',
    goalHint: 'Verify deeper knee load and cleaner contact out in front.',
  },
  {
    id: 'sample-serve-trophy',
    title: 'First Serve · Trophy Pose',
    subtitle: 'Loading phase · Leg drive & shoulder tilt',
    strokeType: 'serve',
    dominantHand: 'right',
    phase: 'before',
    imageUrl: '/src/assets/images/sample_serve_trophy_1795965980132.jpg',
    goalHint: 'Maximize upward leg drive and racket-drop timing.',
  },
];

export const CURATED_DRILL_LIBRARY: CoachingDrill[] = [
  {
    title: 'Drop-Feed Low-to-High Knee Load',
    durationOrReps: '3 sets × 15 balls',
    targetArea: 'Knee Bend (Load)',
    steps: [
      'Drop the ball from shoulder height and sink into a 125° knee bend before the bounce.',
      'Hold your chest angled sideways until the ball reaches waist height.',
      'Drive upward through the front quad into contact and finish over the opposite shoulder.',
    ],
  },
  {
    title: 'Non-Dominant Hand Unit-Turn Catch',
    durationOrReps: '2 sets × 20 shadow swings',
    targetArea: 'Shoulder Unit Turn',
    steps: [
      'Hold the racket throat with your non-hitting hand as soon as you read the incoming ball.',
      'Turn both shoulders until your front shoulder points directly toward the net post.',
      'Release the non-hitting hand forward toward the contact zone to create hip–shoulder coil.',
    ],
  },
  {
    title: 'Two-Ball Contact Extension Marker',
    durationOrReps: '4 sets × 10 feeds',
    targetArea: 'Elbow Extension',
    steps: [
      'Place a cone 35 cm in front of your lead toe along the baseline.',
      'Time every forehand or backhand strike directly above the cone so your elbow stays extended.',
      'Check that your wrist stays relaxed behind the butt cap until impact.',
    ],
  },
  {
    title: 'Pause-at-Trophy Serve Balance',
    durationOrReps: '3 sets × 12 serves',
    targetArea: 'Serve Trophy & Leg Drive',
    steps: [
      'Toss cleanly in front of your lead foot and freeze in the trophy position for one full beat.',
      'Verify front-knee bend and tilted shoulder line before exploding up toward the ball.',
      'Land softly inside the baseline on your lead foot without falling sideways.',
    ],
  },
  {
    title: 'Wall Rhythm Contact-Point Check',
    durationOrReps: '2 × 3 minutes',
    targetArea: 'Contact Height Ratio',
    steps: [
      'Stand 4 meters from a practice wall and rally at 60% pace using only continental/semi-western grips.',
      'Aim every strike into a taped waist-to-rib height band on the wall.',
      'Focus on quiet footwork split-steps between hits rather than swing speed.',
    ],
  },
];
