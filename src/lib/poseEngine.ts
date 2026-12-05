import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type {
  DominantHand,
  FramePoseMetrics,
  MetricBenchmarkStatus,
  NormalizedLandmark,
  StrokeSummaryMetrics,
  StrokeType,
} from '../types/tennis';

let imageLandmarker: PoseLandmarker | null = null;
let videoLandmarker: PoseLandmarker | null = null;
let initPromiseImage: Promise<PoseLandmarker> | null = null;
let initPromiseVideo: Promise<PoseLandmarker> | null = null;

async function createLandmarker(runningMode: 'IMAGE' | 'VIDEO'): Promise<PoseLandmarker> {
  const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: '/mediapipe/pose_landmarker_lite.task',
      delegate: 'GPU',
    },
    runningMode,
    numPoses: 1,
    minPoseDetectionConfidence: 0.45,
    minPosePresenceConfidence: 0.45,
    minTrackingConfidence: 0.45,
  });
}

export async function getImagePoseLandmarker(): Promise<PoseLandmarker> {
  if (imageLandmarker) return imageLandmarker;
  if (!initPromiseImage) {
    initPromiseImage = createLandmarker('IMAGE')
      .then((instance) => {
        imageLandmarker = instance;
        return instance;
      })
      .catch(async (err) => {
        // Fallback to CPU delegate if WebGL/GPU delegate is unavailable
        console.warn('GPU delegate unavailable for MediaPipe IMAGE mode, retrying CPU:', err);
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        const cpuInstance = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/pose_landmarker_lite.task',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          numPoses: 1,
        });
        imageLandmarker = cpuInstance;
        return cpuInstance;
      });
  }
  return initPromiseImage;
}

export async function getVideoPoseLandmarker(): Promise<PoseLandmarker> {
  if (videoLandmarker) return videoLandmarker;
  if (!initPromiseVideo) {
    initPromiseVideo = createLandmarker('VIDEO')
      .then((instance) => {
        videoLandmarker = instance;
        return instance;
      })
      .catch(async (err) => {
        console.warn('GPU delegate unavailable for MediaPipe VIDEO mode, retrying CPU:', err);
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        const cpuInstance = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/pose_landmarker_lite.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
        videoLandmarker = cpuInstance;
        return cpuInstance;
      });
  }
  return initPromiseVideo;
}

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function calculateAngle2D(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark,
): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB === 0 || magCB === 0) return 180;
  const cosine = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return Math.round((Math.acos(cosine) * 180) / Math.PI);
}

function normalizeAzimuthDeg(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = b.x - a.x;
  const dz = (b.z ?? 0) - (a.z ?? 0);
  const raw = Math.abs((Math.atan2(dz, dx) * 180) / Math.PI);
  return raw > 90 ? 180 - raw : raw;
}

export function computeFrameMetrics(
  landmarks: NormalizedLandmark[],
  frameIndex: number,
  timestampMs: number,
  dominantHand: DominantHand,
  prevFrame?: { landmarks: NormalizedLandmark[]; timestampMs: number },
): FramePoseMetrics {
  const lShoulder = landmarks[11];
  const rShoulder = landmarks[12];
  const lElbow = landmarks[13];
  const rElbow = landmarks[14];
  const lWrist = landmarks[15];
  const rWrist = landmarks[16];
  const lHip = landmarks[23];
  const rHip = landmarks[24];
  const lKnee = landmarks[25];
  const rKnee = landmarks[26];
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];

  const leftKneeAngle = calculateAngle2D(lHip, lKnee, lAnkle);
  const rightKneeAngle = calculateAngle2D(rHip, rKnee, rAnkle);
  const lVis = lKnee.visibility ?? 1;
  const rVis = rKnee.visibility ?? 1;

  let kneeBendDeg = rightKneeAngle;
  if (lVis > 0.45 && rVis > 0.45) {
    kneeBendDeg = Math.min(leftKneeAngle, rightKneeAngle);
  } else if (lVis > rVis) {
    kneeBendDeg = leftKneeAngle;
  }

  const domShoulder = dominantHand === 'right' ? rShoulder : lShoulder;
  const domElbow = dominantHand === 'right' ? rElbow : lElbow;
  const domWrist = dominantHand === 'right' ? rWrist : lWrist;

  const elbowExtensionDeg = calculateAngle2D(domShoulder, domElbow, domWrist);

  // Shoulder unit turn angle (0° = square to camera, 90° = completely sideways)
  const shoulderTurnDeg = Math.round(normalizeAzimuthDeg(lShoulder, rShoulder));
  const hipTurnDeg = Math.round(normalizeAzimuthDeg(lHip, rHip));
  const hipShoulderSepDeg = Math.min(60, Math.abs(shoulderTurnDeg - hipTurnDeg));

  const shoulderMidY = (lShoulder.y + rShoulder.y) / 2;
  const hipMidY = (lHip.y + rHip.y) / 2;
  const shoulderMidX = (lShoulder.x + rShoulder.x) / 2;
  const hipMidX = (lHip.x + rHip.x) / 2;

  const torsoHeight = Math.max(0.05, Math.hypot(shoulderMidX - hipMidX, shoulderMidY - hipMidY));
  // Lower Y is higher in image coordinates
  const verticalSpan = Math.max(0.04, hipMidY - shoulderMidY);
  const wristHeightPct = Math.round(((hipMidY - domWrist.y) / verticalSpan) * 100);

  let wristSpeedNorm = 0;
  if (prevFrame) {
    const dtSec = (timestampMs - prevFrame.timestampMs) / 1000;
    if (dtSec > 0.005) {
      const prevWrist = dominantHand === 'right' ? prevFrame.landmarks[16] : prevFrame.landmarks[15];
      const disp = dist2D(domWrist, prevWrist);
      wristSpeedNorm = Number((disp / torsoHeight / dtSec).toFixed(2));
    }
  }

  return {
    frameIndex,
    timestampMs,
    kneeBendDeg,
    elbowExtensionDeg,
    shoulderTurnDeg,
    hipShoulderSepDeg,
    wristHeightPct,
    wristSpeedNorm,
    landmarks,
  };
}

interface BenchmarkRange {
  kneeBend: [number, number];
  elbowExtension: [number, number];
  shoulderTurn: [number, number];
  hipShoulderSep: [number, number];
  wristHeight: [number, number];
  wristSpeed: [number, number];
}

const PRO_BENCHMARKS: Record<StrokeType, BenchmarkRange> = {
  forehand: {
    kneeBend: [115, 138],
    elbowExtension: [142, 168],
    shoulderTurn: [42, 68],
    hipShoulderSep: [16, 34],
    wristHeight: [45, 85],
    wristSpeed: [4.5, 8.5],
  },
  backhand: {
    kneeBend: [114, 136],
    elbowExtension: [148, 172],
    shoulderTurn: [48, 72],
    hipShoulderSep: [18, 35],
    wristHeight: [45, 82],
    wristSpeed: [4.0, 7.8],
  },
  serve: {
    kneeBend: [108, 130],
    elbowExtension: [152, 176],
    shoulderTurn: [38, 65],
    hipShoulderSep: [15, 32],
    wristHeight: [130, 195],
    wristSpeed: [6.0, 11.0],
  },
  volley: {
    kneeBend: [122, 144],
    elbowExtension: [128, 154],
    shoulderTurn: [22, 42],
    hipShoulderSep: [8, 22],
    wristHeight: [65, 105],
    wristSpeed: [2.2, 4.8],
  },
};

function evaluateBenchmark(
  key: MetricBenchmarkStatus['key'],
  label: string,
  unit: string,
  measured: number | null,
  [proMin, proMax]: [number, number],
): MetricBenchmarkStatus {
  const proRangeLabel = `${proMin}–${proMax}${unit}`;
  if (measured === null) {
    return {
      key,
      label,
      unit,
      measured: null,
      proRangeLabel,
      proMin,
      proMax,
      status: 'Single Frame',
      deltaText: 'Video required',
    };
  }

  if (measured >= proMin && measured <= proMax) {
    return {
      key,
      label,
      unit,
      measured,
      proRangeLabel,
      proMin,
      proMax,
      status: 'In Range',
      deltaText: 'On target',
    };
  }

  const diff = measured < proMin ? measured - proMin : measured - proMax;
  const span = Math.max(1, proMax - proMin);
  const absDiff = Math.abs(diff);
  const status: MetricBenchmarkStatus['status'] =
    absDiff <= Math.max(10, span * 0.45) ? 'Needs Focus' : 'Outside Target';

  const sign = diff > 0 ? '+' : '';
  return {
    key,
    label,
    unit,
    measured,
    proRangeLabel,
    proMin,
    proMax,
    status,
    deltaText: `${sign}${Number(diff.toFixed(1))}${unit} vs range`,
  };
}

export function summarizeStrokeFrames(
  frames: FramePoseMetrics[],
  strokeType: StrokeType,
): StrokeSummaryMetrics {
  const isMultiFrame = frames.length > 1;
  if (frames.length === 0) {
    const emptyBenchmarks = [
      evaluateBenchmark('kneeBend', 'Knee Bend (Load)', '°', 0, PRO_BENCHMARKS[strokeType].kneeBend),
    ];
    return {
      peakFrameIndex: 0,
      totalFramesAnalyzed: 0,
      isMultiFrame: false,
      minKneeBendDeg: 0,
      contactElbowDeg: 0,
      maxShoulderTurnDeg: 0,
      maxHipShoulderSepDeg: 0,
      contactWristHeightPct: 0,
      peakWristSpeedNorm: null,
      benchmarks: emptyBenchmarks,
    };
  }

  // Peak frame: highest wrist speed in multi-frame, else frame 0
  let peakFrame = frames[0];
  if (isMultiFrame) {
    for (const f of frames) {
      if (f.wristSpeedNorm > peakFrame.wristSpeedNorm) {
        peakFrame = f;
      }
    }
  }

  const minKneeBendDeg = Math.min(...frames.map((f) => f.kneeBendDeg));
  const maxShoulderTurnDeg = Math.max(...frames.map((f) => f.shoulderTurnDeg));
  const maxHipShoulderSepDeg = Math.max(...frames.map((f) => f.hipShoulderSepDeg));
  const contactElbowDeg = peakFrame.elbowExtensionDeg;
  const contactWristHeightPct = peakFrame.wristHeightPct;
  const peakWristSpeedNorm = isMultiFrame
    ? Number(Math.max(...frames.map((f) => f.wristSpeedNorm)).toFixed(2))
    : null;

  const ranges = PRO_BENCHMARKS[strokeType];
  const benchmarks: MetricBenchmarkStatus[] = [
    evaluateBenchmark('kneeBend', 'Knee Bend (Load)', '°', minKneeBendDeg, ranges.kneeBend),
    evaluateBenchmark('elbowExtension', 'Elbow Extension', '°', contactElbowDeg, ranges.elbowExtension),
    evaluateBenchmark('shoulderTurn', 'Shoulder Unit Turn', '°', maxShoulderTurnDeg, ranges.shoulderTurn),
    evaluateBenchmark('hipShoulderSep', 'Hip–Shoulder Separation', '°', maxHipShoulderSepDeg, ranges.hipShoulderSep),
    evaluateBenchmark('wristHeight', 'Contact Height Ratio', '%', contactWristHeightPct, ranges.wristHeight),
    evaluateBenchmark('wristSpeed', 'Peak Wrist Velocity', ' t/s', peakWristSpeedNorm, ranges.wristSpeed),
  ];

  return {
    peakFrameIndex: peakFrame.frameIndex,
    totalFramesAnalyzed: frames.length,
    isMultiFrame,
    minKneeBendDeg,
    contactElbowDeg,
    maxShoulderTurnDeg,
    maxHipShoulderSepDeg,
    contactWristHeightPct,
    peakWristSpeedNorm,
    benchmarks,
  };
}

const POSE_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 31],
  [28, 32],
];

function drawAngleArc(
  ctx: CanvasRenderingContext2D,
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark,
  w: number,
  h: number,
  angleDeg: number,
  color: string,
) {
  const bx = b.x * w;
  const by = b.y * h;
  const startAngle = Math.atan2(a.y * h - by, a.x * w - bx);
  const endAngle = Math.atan2(c.y * h - by, c.x * w - bx);

  let diff = endAngle - startAngle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;

  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, 22, startAngle, startAngle + diff, diff < 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const label = `${angleDeg}°`;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  const metrics = ctx.measureText(label);
  const padX = 6;
  const boxW = metrics.width + padX * 2;
  const boxH = 20;
  const lx = Math.min(w - boxW - 6, Math.max(6, bx + 14));
  const ly = Math.min(h - boxH - 6, Math.max(6, by - 12));

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, boxW, boxH, 4);
  ctx.fill();

  ctx.fillStyle = '#ECFCCB';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, lx + padX, ly + boxH / 2 + 0.5);
  ctx.restore();
}

export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  metrics: FramePoseMetrics,
  dominantHand: DominantHand,
  options: { showSkeleton: boolean; showAngles: boolean },
) {
  const { landmarks } = metrics;
  if (!landmarks || landmarks.length < 29) return;

  if (options.showSkeleton) {
    const domConnections =
      dominantHand === 'right'
        ? new Set(['12-14', '14-16'])
        : new Set(['11-13', '13-15']);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [i, j] of POSE_CONNECTIONS) {
      const p1 = landmarks[i];
      const p2 = landmarks[j];
      if (!p1 || !p2) continue;
      if ((p1.visibility ?? 1) < 0.25 || (p2.visibility ?? 1) < 0.25) continue;

      const isDomArm = domConnections.has(`${i}-${j}`);
      // Dark under-stroke for daylight court contrast
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = isDomArm ? 6 : 4.5;
      ctx.stroke();

      // Main crisp vector line
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.strokeStyle = isDomArm ? '#84CC16' : '#F8FAFC';
      ctx.lineWidth = isDomArm ? 3.5 : 2.2;
      ctx.stroke();
    }

    const keyIndices = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
    const domWristIdx = dominantHand === 'right' ? 16 : 15;
    for (const idx of keyIndices) {
      const pt = landmarks[idx];
      if (!pt || (pt.visibility ?? 1) < 0.25) continue;
      const isWrist = idx === domWristIdx;
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, isWrist ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isWrist ? '#84CC16' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();
    }
    ctx.restore();
  }

  if (options.showAngles) {
    const domShoulder = landmarks[dominantHand === 'right' ? 12 : 11];
    const domElbow = landmarks[dominantHand === 'right' ? 14 : 13];
    const domWrist = landmarks[dominantHand === 'right' ? 16 : 15];
    drawAngleArc(
      ctx,
      domShoulder,
      domElbow,
      domWrist,
      width,
      height,
      metrics.elbowExtensionDeg,
      '#84CC16',
    );

    const lKneeAng = calculateAngle2D(landmarks[23], landmarks[25], landmarks[27]);
    const rKneeAng = calculateAngle2D(landmarks[24], landmarks[26], landmarks[28]);
    const useLeft = lKneeAng <= rKneeAng && (landmarks[25].visibility ?? 1) > 0.35;
    const hip = landmarks[useLeft ? 23 : 24];
    const knee = landmarks[useLeft ? 25 : 26];
    const ankle = landmarks[useLeft ? 27 : 28];
    drawAngleArc(
      ctx,
      hip,
      knee,
      ankle,
      width,
      height,
      metrics.kneeBendDeg,
      '#38BDF8',
    );
  }
}

export async function analyzeImageElement(
  img: HTMLImageElement,
  dominantHand: DominantHand,
  strokeType: StrokeType,
): Promise<{
  frames: FramePoseMetrics[];
  summary: StrokeSummaryMetrics;
  annotatedDataUrl: string;
  rawDataUrl: string;
}> {
  const landmarker = await getImagePoseLandmarker();
  const result = landmarker.detect(img);
  const rawLandmarks = result.landmarks?.[0];

  if (!rawLandmarks || rawLandmarks.length === 0) {
    throw new Error(
      'No full-body player pose detected in this image. Ensure the player is clearly visible from head to shoes.',
    );
  }

  const normalized: NormalizedLandmark[] = rawLandmarks.map((lm) => ({
    x: lm.x,
    y: lm.y,
    z: lm.z,
    visibility: lm.visibility,
  }));

  const frameMetrics = computeFrameMetrics(normalized, 0, 0, dominantHand);
  const frames = [frameMetrics];
  const summary = summarizeStrokeFrames(frames, strokeType);

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = img.naturalWidth || img.width || 960;
  rawCanvas.height = img.naturalHeight || img.height || 720;
  const rawCtx = rawCanvas.getContext('2d')!;
  rawCtx.drawImage(img, 0, 0, rawCanvas.width, rawCanvas.height);
  const rawDataUrl = rawCanvas.toDataURL('image/jpeg', 0.88);

  const annCanvas = document.createElement('canvas');
  annCanvas.width = rawCanvas.width;
  annCanvas.height = rawCanvas.height;
  const annCtx = annCanvas.getContext('2d')!;
  annCtx.drawImage(img, 0, 0, annCanvas.width, annCanvas.height);
  drawPoseOverlay(annCtx, annCanvas.width, annCanvas.height, frameMetrics, dominantHand, {
    showSkeleton: true,
    showAngles: true,
  });
  const annotatedDataUrl = annCanvas.toDataURL('image/jpeg', 0.9);

  return { frames, summary, annotatedDataUrl, rawDataUrl };
}

let lastGlobalVideoTsMs = 0;

export function nextMonotonicVideoTs(desiredMs?: number): number {
  const candidate =
    typeof desiredMs === 'number' && Number.isFinite(desiredMs)
      ? Math.round(desiredMs)
      : Math.round(performance.now());
  lastGlobalVideoTsMs = Math.max(lastGlobalVideoTsMs + 1, candidate);
  return lastGlobalVideoTsMs;
}

export async function detectLiveWebcamFrame(
  video: HTMLVideoElement,
  dominantHand: DominantHand,
): Promise<FramePoseMetrics | null> {
  if (video.readyState < 2 || video.videoWidth === 0) return null;
  const landmarker = await getVideoPoseLandmarker();
  const ts = nextMonotonicVideoTs(performance.now());
  const result = landmarker.detectForVideo(video, ts);
  const rawLandmarks = result.landmarks?.[0];
  if (!rawLandmarks || rawLandmarks.length < 29) return null;

  const normalized: NormalizedLandmark[] = rawLandmarks.map((lm) => ({
    x: lm.x,
    y: lm.y,
    z: lm.z,
    visibility: lm.visibility,
  }));
  return computeFrameMetrics(normalized, 0, ts, dominantHand);
}

export function interpolateFrameAtMs(
  frames: FramePoseMetrics[],
  targetMs: number,
  dominantHand: DominantHand,
): FramePoseMetrics | undefined {
  if (frames.length === 0) return undefined;
  if (frames.length === 1 || targetMs <= frames[0].timestampMs) return frames[0];
  const last = frames[frames.length - 1];
  if (targetMs >= last.timestampMs) return last;

  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].timestampMs <= targetMs) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = frames[lo];
  const b = frames[hi];
  const span = b.timestampMs - a.timestampMs;
  if (span <= 0) return a;

  const t = Math.max(0, Math.min(1, (targetMs - a.timestampMs) / span));
  const interpolatedLandmarks: NormalizedLandmark[] = a.landmarks.map((lmA, idx) => {
    const lmB = b.landmarks[idx] ?? lmA;
    return {
      x: lmA.x + (lmB.x - lmA.x) * t,
      y: lmA.y + (lmB.y - lmA.y) * t,
      z: lmA.z + (lmB.z - lmA.z) * t,
      visibility:
        lmA.visibility !== undefined && lmB.visibility !== undefined
          ? lmA.visibility + (lmB.visibility - lmA.visibility) * t
          : lmA.visibility,
    };
  });

  const base = computeFrameMetrics(
    interpolatedLandmarks,
    t < 0.5 ? a.frameIndex : b.frameIndex,
    targetMs,
    dominantHand,
  );
  return {
    ...base,
    wristSpeedNorm: Number((a.wristSpeedNorm + (b.wristSpeedNorm - a.wristSpeedNorm) * t).toFixed(2)),
  };
}

async function resolveVideoDuration(video: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(video.duration) && video.duration > 0 && video.duration !== Infinity) {
    return video.duration;
  }
  // MediaRecorder WebM blobs often report Infinity duration until seeked to end
  await new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = 1e7;
    window.setTimeout(resolve, 600);
  });
  const resolved = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 3;
  await new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = 0;
    window.setTimeout(resolve, 300);
  });
  return resolved;
}

export async function analyzeVideoElement(
  video: HTMLVideoElement,
  dominantHand: DominantHand,
  strokeType: StrokeType,
  onProgress?: (pct: number) => void,
): Promise<{
  frames: FramePoseMetrics[];
  summary: StrokeSummaryMetrics;
  annotatedDataUrl: string;
  rawDataUrl: string;
}> {
  const landmarker = await getVideoPoseLandmarker();
  const duration = await resolveVideoDuration(video);
  // Sample ~20 fps up to 90 frames for tight video-to-skeleton sync
  const targetCount = Math.min(90, Math.max(16, Math.round(duration * 20)));
  const stepSec = duration / targetCount;

  const offscreen = document.createElement('canvas');
  offscreen.width = video.videoWidth || 960;
  offscreen.height = video.videoHeight || 540;
  const ctx = offscreen.getContext('2d')!;

  const frames: FramePoseMetrics[] = [];
  let prevSample: { landmarks: NormalizedLandmark[]; timestampMs: number } | undefined;

  for (let i = 0; i < targetCount; i++) {
    const targetSec = Math.min(Math.max(0, duration - 0.02), i * stepSec);
    await new Promise<void>((resolve) => {
      const handleSeeked = () => {
        video.removeEventListener('seeked', handleSeeked);
        resolve();
      };
      video.addEventListener('seeked', handleSeeked);
      video.currentTime = targetSec;
      window.setTimeout(resolve, 400);
    });

    ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
    const clipTimestampMs = Math.round(video.currentTime * 1000);
    const mpTimestampMs = nextMonotonicVideoTs(lastGlobalVideoTsMs + 16);

    const result = landmarker.detectForVideo(offscreen, mpTimestampMs);
    const rawLandmarks = result.landmarks?.[0];
    if (rawLandmarks && rawLandmarks.length >= 29) {
      const normalized: NormalizedLandmark[] = rawLandmarks.map((lm) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility,
      }));
      const fm = computeFrameMetrics(
        normalized,
        frames.length,
        clipTimestampMs,
        dominantHand,
        prevSample,
      );
      frames.push(fm);
      prevSample = { landmarks: normalized, timestampMs: clipTimestampMs };
    }

    onProgress?.(Math.round(((i + 1) / targetCount) * 100));
  }

  if (frames.length === 0) {
    throw new Error(
      'No full-body tennis pose could be tracked in this video clip. Try a clearer side-on court clip.',
    );
  }

  const summary = summarizeStrokeFrames(frames, strokeType);
  const peakFrame = frames[summary.peakFrameIndex] ?? frames[0];

  // Capture raw & annotated snapshot at peak frame and reset video to start
  await new Promise<void>((resolve) => {
    const handleSeeked = () => {
      video.removeEventListener('seeked', handleSeeked);
      resolve();
    };
    video.addEventListener('seeked', handleSeeked);
    video.currentTime = peakFrame.timestampMs / 1000;
    window.setTimeout(resolve, 400);
  });

  ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
  const rawDataUrl = offscreen.toDataURL('image/jpeg', 0.88);

  drawPoseOverlay(ctx, offscreen.width, offscreen.height, peakFrame, dominantHand, {
    showSkeleton: true,
    showAngles: true,
  });
  const annotatedDataUrl = offscreen.toDataURL('image/jpeg', 0.9);

  return { frames, summary, annotatedDataUrl, rawDataUrl };
}

export function buildPoseCsv(sessionTitle: string, frames: FramePoseMetrics[]): string {
  const headers = [
    'session',
    'frame_index',
    'timestamp_ms',
    'knee_bend_deg',
    'elbow_extension_deg',
    'shoulder_turn_deg',
    'hip_shoulder_sep_deg',
    'wrist_height_pct',
    'wrist_speed_torso_per_sec',
  ];
  const rows = frames.map((f) => [
    `"${sessionTitle.replace(/"/g, '""')}"`,
    f.frameIndex,
    f.timestampMs,
    f.kneeBendDeg,
    f.elbowExtensionDeg,
    f.shoulderTurnDeg,
    f.hipShoulderSepDeg,
    f.wristHeightPct,
    f.wristSpeedNorm,
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
