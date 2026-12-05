import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Video as VideoIcon,
} from 'lucide-react';
import type { DominantHand, FramePoseMetrics, StrokeSession } from '../types/tennis';
import {
  detectLiveWebcamFrame,
  drawPoseOverlay,
  interpolateFrameAtMs,
} from '../lib/poseEngine';

interface PoseViewportProps {
  session: StrokeSession | null;
  activeFrameIdx: number;
  onSelectFrameIdx: (idx: number) => void;
  dominantHand: DominantHand;
  isProcessing: boolean;
  progressPct: number;
  webcamStream: MediaStream | null;
  isRecordingWebcam: boolean;
  recordingCountdown: number;
  onRequestUpload?: () => void;
}

type VideoFrameCallback = (
  now: DOMHighResTimeStamp,
  metadata: { mediaTime: number },
) => void;

type VideoElementWithRVFC = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: VideoFrameCallback) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

export const PoseViewport: React.FC<PoseViewportProps> = ({
  session,
  activeFrameIdx,
  onSelectFrameIdx,
  dominantHand,
  isProcessing,
  progressPct,
  webcamStream,
  isRecordingWebcam,
  recordingCountdown,
  onRequestUpload,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const onSelectFrameIdxRef = useRef(onSelectFrameIdx);
  onSelectFrameIdxRef.current = onSelectFrameIdx;
  const lastReportedIdxRef = useRef<number>(-1);

  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showAngles, setShowAngles] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<0.25 | 0.5 | 1>(0.5);
  const [imageError, setImageError] = useState(false);

  // Attach live webcam stream + run live MediaPipe skeleton preview
  useEffect(() => {
    const vid = webcamVideoRef.current;
    const canvas = webcamCanvasRef.current;
    if (!vid) return;

    if (!webcamStream) {
      vid.srcObject = null;
      return;
    }

    vid.srcObject = webcamStream;
    vid.play().catch(() => {});

    let cancelled = false;
    let rafId = 0;
    let busy = false;

    const loop = async () => {
      if (cancelled) return;
      if (canvas && vid.readyState >= 2 && vid.videoWidth > 0 && !busy) {
        busy = true;
        try {
          if (canvas.width !== vid.videoWidth || canvas.height !== vid.videoHeight) {
            canvas.width = vid.videoWidth;
            canvas.height = vid.videoHeight;
          }
          const metrics = await detectLiveWebcamFrame(vid, dominantHand);
          const ctx = canvas.getContext('2d');
          if (ctx && !cancelled) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (metrics) {
              drawPoseOverlay(ctx, canvas.width, canvas.height, metrics, dominantHand, {
                showSkeleton,
                showAngles,
              });
            }
          }
        } catch {
          // Ignore transient webcam frame errors
        } finally {
          busy = false;
        }
      }
      if (!cancelled) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [webcamStream, dominantHand, showSkeleton, showAngles]);

  // Reset error & play state on session change
  useEffect(() => {
    setImageError(false);
    setIsPlaying(false);
    lastReportedIdxRef.current = -1;
  }, [session?.id]);

  // Synchronized rendering for still images and multi-frame videos (does NOT tear down on activeFrameIdx!)
  useEffect(() => {
    if (webcamStream || !session) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (session.mediaKind === 'image') {
      if (!session.mediaUrl) {
        setImageError(true);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        canvas.width = img.naturalWidth || 960;
        canvas.height = img.naturalHeight || 720;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const frame = session.frames[0];
        if (frame) {
          drawPoseOverlay(ctx, canvas.width, canvas.height, frame, session.dominantHand, {
            showSkeleton,
            showAngles,
          });
        }
      };
      img.onerror = () => setImageError(true);
      img.src = session.mediaUrl;
      return;
    }

    const vid = videoRef.current as VideoElementWithRVFC | null;
    if (!vid) return;

    const drawForMediaTimeMs = (mediaTimeMs: number, updateSlider: boolean) => {
      const w = vid.videoWidth || 960;
      const h = vid.videoHeight || 540;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      const interpolated = interpolateFrameAtMs(
        session.frames,
        mediaTimeMs,
        session.dominantHand,
      );
      if (interpolated) {
        drawPoseOverlay(ctx, w, h, interpolated, session.dominantHand, {
          showSkeleton,
          showAngles,
        });
        if (updateSlider && interpolated.frameIndex !== lastReportedIdxRef.current) {
          lastReportedIdxRef.current = interpolated.frameIndex;
          onSelectFrameIdxRef.current(interpolated.frameIndex);
        }
      }
    };

    // Draw initial frame immediately
    drawForMediaTimeMs(vid.currentTime * 1000, false);

    let rafId = 0;
    let rvfcId = 0;
    let activeLoop = false;

    const startSyncLoop = () => {
      if (activeLoop) return;
      activeLoop = true;

      if (typeof vid.requestVideoFrameCallback === 'function') {
        const onVideoFrame: VideoFrameCallback = (_now, metadata) => {
          if (!activeLoop) return;
          drawForMediaTimeMs(metadata.mediaTime * 1000, true);
          if (!vid.paused && !vid.ended) {
            rvfcId = vid.requestVideoFrameCallback!(onVideoFrame);
          } else {
            activeLoop = false;
          }
        };
        rvfcId = vid.requestVideoFrameCallback(onVideoFrame);
      } else {
        const tick = () => {
          if (!activeLoop) return;
          drawForMediaTimeMs(vid.currentTime * 1000, true);
          if (!vid.paused && !vid.ended) {
            rafId = requestAnimationFrame(tick);
          } else {
            activeLoop = false;
          }
        };
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopSyncLoop = () => {
      activeLoop = false;
      cancelAnimationFrame(rafId);
      if (rvfcId && typeof vid.cancelVideoFrameCallback === 'function') {
        vid.cancelVideoFrameCallback(rvfcId);
        rvfcId = 0;
      }
    };

    // If user toggles Skeleton/Angles while video is already playing, keep syncing seamlessly
    if (!vid.paused && !vid.ended) {
      startSyncLoop();
    }

    const handleLoadedMetadata = () => {
      drawForMediaTimeMs(vid.currentTime * 1000, false);
    };
    const handlePlay = () => {
      setIsPlaying(true);
      startSyncLoop();
    };
    const handlePause = () => {
      setIsPlaying(false);
      stopSyncLoop();
      drawForMediaTimeMs(vid.currentTime * 1000, true);
    };
    const handleSeeked = () => {
      drawForMediaTimeMs(vid.currentTime * 1000, false);
    };
    const handleTimeUpdate = () => {
      if (vid.paused) {
        drawForMediaTimeMs(vid.currentTime * 1000, false);
      }
    };

    vid.addEventListener('loadedmetadata', handleLoadedMetadata);
    vid.addEventListener('play', handlePlay);
    vid.addEventListener('pause', handlePause);
    vid.addEventListener('ended', handlePause);
    vid.addEventListener('seeked', handleSeeked);
    vid.addEventListener('timeupdate', handleTimeUpdate);

    return () => {
      stopSyncLoop();
      vid.removeEventListener('loadedmetadata', handleLoadedMetadata);
      vid.removeEventListener('play', handlePlay);
      vid.removeEventListener('pause', handlePause);
      vid.removeEventListener('ended', handlePause);
      vid.removeEventListener('seeked', handleSeeked);
      vid.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [session, showSkeleton, showAngles, webcamStream]);

  // Seek video when user scrubs slider or clicks kinematic chart
  const handleScrubFrame = (idx: number) => {
    lastReportedIdxRef.current = idx;
    onSelectFrameIdx(idx);
    if (session?.mediaKind === 'video' && videoRef.current && session.frames[idx]) {
      videoRef.current.pause();
      videoRef.current.currentTime = session.frames[idx].timestampMs / 1000;
    }
  };

  // Sync external chart clicks (when user clicks KinematicChart while paused)
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !session || session.mediaKind !== 'video') return;
    if (!vid.paused) return;
    const targetFrame = session.frames[activeFrameIdx];
    if (!targetFrame) return;
    const targetSec = targetFrame.timestampMs / 1000;
    if (Math.abs(vid.currentTime - targetSec) > 0.04) {
      vid.currentTime = targetSec;
    }
  }, [activeFrameIdx, session]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = playbackRate;
    if (vid.paused) {
      if (vid.ended) vid.currentTime = 0;
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const changeRate = (rate: 0.25 | 0.5 | 1) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const activeFrame: FramePoseMetrics | undefined =
    session?.frames[activeFrameIdx] ?? session?.frames[0];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Viewport Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
          {webcamStream ? (
            <span className="font-medium text-slate-900">
              {isRecordingWebcam
                ? `Recording stroke clip (${recordingCountdown}s remaining)`
                : 'Live Camera Preview · Position full body side-on'}
            </span>
          ) : session ? (
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-slate-900 truncate">{session.title}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize whitespace-nowrap">{session.strokeType}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize whitespace-nowrap">
                {session.phase === 'before' ? 'Baseline (Before)' : 'Retest (After)'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {session.frames.length} {session.frames.length === 1 ? 'frame' : 'frames'}
              </span>
            </div>
          ) : (
            <span>Select a sample stroke or upload a video to begin</span>
          )}
        </div>

        {session && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSkeleton((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showSkeleton
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {showSkeleton ? (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Skeleton</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAngles((a) => !a)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showAngles
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Angles</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Media Canvas Container */}
      <div className="relative bg-slate-950 aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
        {webcamStream ? (
          <>
            <video
              ref={webcamVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-contain -scale-x-100"
            />
            <canvas
              ref={webcamCanvasRef}
              className="absolute inset-0 w-full h-full object-contain -scale-x-100 pointer-events-none"
            />
          </>
        ) : session ? (
          session.mediaKind === 'video' ? (
            session.mediaUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={session.mediaUrl}
                  playsInline
                  muted
                  onClick={togglePlay}
                  className="w-full h-full object-contain cursor-pointer"
                />
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />
                {!isPlaying && !isProcessing && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="Play stroke video"
                    className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white border border-white/25 flex items-center justify-center transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <Play className="w-6 h-6 ml-0.5" aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
                {session.keyframeDataUrl || session.rawKeyframeDataUrl ? (
                  <img
                    src={session.keyframeDataUrl || session.rawKeyframeDataUrl}
                    alt={session.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain opacity-90"
                  />
                ) : (
                  <div className="text-center p-6 text-slate-300">
                    <VideoIcon className="w-10 h-10 mx-auto mb-2 text-slate-400" aria-hidden="true" />
                    <p className="text-sm font-medium text-white">{session.title}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Cloud telemetry loaded. Video file lives on the original device.
                    </p>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 right-3 px-3.5 py-2.5 bg-slate-950/90 border border-slate-700 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
                  <span>Saved telemetry preview. Re-upload this video clip to restore playback.</span>
                  {onRequestUpload && (
                    <button
                      type="button"
                      onClick={onRequestUpload}
                      className="px-3 py-1.5 font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
                    >
                      Re-upload Video
                    </button>
                  )}
                </div>
              </div>
            )
          ) : imageError ? (
            <div className="flex flex-col items-center justify-center text-center p-8 text-slate-300 bg-gradient-to-br from-slate-900 to-slate-800 w-full h-full">
              <VideoIcon className="w-10 h-10 mb-3 text-slate-400" aria-hidden="true" />
              <p className="text-sm font-medium text-white">{session.title}</p>
              <p className="text-xs text-slate-400 mt-1">
                Media preview unavailable. Upload a new clip or select another sample.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="w-full h-full object-contain"
              aria-label={`Pose skeleton overlay for ${session.title}`}
            />
          )
        ) : (
          <div className="text-center p-8 text-slate-400">
            <VideoIcon className="w-10 h-10 mx-auto mb-3 text-slate-500" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-200">No stroke clip loaded</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Choose one of the court samples above, record with your webcam, or upload a side-on phone video.
            </p>
          </div>
        )}

        {/* Frame Processing Progress Overlay */}
        {isProcessing && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-white">
            <div className="w-56 bg-slate-800 h-2 rounded-full overflow-hidden mb-3">
              <div
                className="bg-lime-400 h-full transition-all duration-150"
                style={{ width: `${Math.max(8, progressPct)}%` }}
              />
            </div>
            <p className="text-sm font-medium">Tracking 33-point body landmarks</p>
            <p className="text-xs text-slate-300 font-mono tabular-nums mt-1">
              {progressPct}% complete
            </p>
          </div>
        )}
      </div>

      {/* Video Scrubber & Playback Controls */}
      {!webcamStream && session && session.mediaKind === 'video' && session.mediaUrl && (
        <div className="px-4 py-3 border-t border-slate-200 bg-white space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleScrubFrame(Math.max(0, activeFrameIdx - 1))}
                disabled={activeFrameIdx <= 0}
                aria-label="Previous frame"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleScrubFrame(Math.min(session.frames.length - 1, activeFrameIdx + 1))
                }
                disabled={activeFrameIdx >= session.frames.length - 1}
                aria-label="Next frame"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleScrubFrame(session.summary.peakFrameIndex)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Jump to Peak</span>
              </button>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
              {([0.25, 0.5, 1] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => changeRate(rate)}
                  className={`px-2 py-1 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 ${
                    playbackRate === rate
                      ? 'bg-white text-slate-900 shadow-xs font-medium'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          {session.frames.length > 1 && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-slate-500 w-20 shrink-0">
                Frame {activeFrameIdx + 1}/{session.frames.length}
              </span>
              <input
                type="range"
                min={0}
                max={session.frames.length - 1}
                value={activeFrameIdx}
                onChange={(e) => handleScrubFrame(Number(e.target.value))}
                aria-label="Scrub analyzed video frame"
                className="w-full accent-blue-700 cursor-pointer"
              />
              <span className="text-xs font-mono tabular-nums text-slate-500 w-16 text-right shrink-0">
                {((activeFrame?.timestampMs ?? 0) / 1000).toFixed(2)}s
              </span>
            </div>
          )}
        </div>
      )}

      {/* Active Frame Telemetry Strip */}
      {!webcamStream && activeFrame && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-500">Frame Knee Angle</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
              {activeFrame.kneeBendDeg}°
            </div>
          </div>
          <div>
            <div className="text-slate-500">Elbow Extension</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
              {activeFrame.elbowExtensionDeg}°
            </div>
          </div>
          <div>
            <div className="text-slate-500">Shoulder Turn</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
              {activeFrame.shoulderTurnDeg}°
            </div>
          </div>
          <div>
            <div className="text-slate-500">Hip–Shoulder Sep.</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
              {activeFrame.hipShoulderSepDeg}°
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
