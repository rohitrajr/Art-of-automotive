import React, { useEffect, useRef } from 'react';
import type { EndlessTrackSpec, ReplaySnapshot } from './endlessTypes';
import type { CarId } from '../race/raceData';

interface CrashReplayCanvasProps {
  frames: ReplaySnapshot[];
  track: EndlessTrackSpec;
  carId: CarId;
  reducedMotion: boolean;
}

/**
 * Plays back the last ~3 seconds of the run in slow motion on the Game Over screen.
 */
export const CrashReplayCanvas: React.FC<CrashReplayCanvasProps> = ({
  frames,
  track,
  carId,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || frames.length === 0) return;

    let raf = 0;
    let idx = 0;
    let tickCounter = 0;

    const renderFrame = (snap: ReplaySnapshot) => {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = track.skyTop;
      ctx.fillRect(0, 0, W, H);

      const roadHalf = W * 0.34 * track.laneScale;
      const cx = W * 0.5 + snap.roadShift * 36;

      ctx.fillStyle = track.shoulderColor;
      ctx.fillRect(cx - roadHalf - 10, 0, (roadHalf + 10) * 2, H);
      ctx.fillStyle = track.roadColor;
      ctx.fillRect(cx - roadHalf, 0, roadHalf * 2, H);

      ctx.strokeStyle = 'rgba(245,241,234,0.35)';
      ctx.setLineDash([12, 12]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, H);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw captured hazards
      snap.hazards.forEach((hz) => {
        const hx = cx + hz.x * roadHalf;
        const hy = hz.relY * H;
        ctx.fillStyle = hz.color;
        ctx.beginPath();
        ctx.roundRect(hx - hz.w * 0.3, hy - hz.h * 0.3, hz.w * 0.6, hz.h * 0.6, 4);
        ctx.fill();
      });

      // Draw player car
      const px = cx + snap.playerX * roadHalf;
      const py = H * 0.76;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(snap.playerAngle);
      ctx.fillStyle = carId === 'aero' ? '#F45116' : carId === 'power' ? '#111111' : '#F5F1EA';
      ctx.strokeStyle = carId === 'power' ? '#F45116' : '#111111';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-10, -18, 20, 36, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (snap.hitFlash > 0 && !reducedMotion) {
        ctx.fillStyle = `rgba(244, 81, 22, ${(snap.hitFlash * 0.4).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Slow-mo label
      ctx.fillStyle = 'rgba(17,17,17,0.75)';
      ctx.fillRect(8, 8, 92, 20);
      ctx.fillStyle = '#F45116';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('0.5x REPLAY', 16, 21);
    };

    if (reducedMotion) {
      renderFrame(frames[frames.length - 1]);
      return;
    }

    const loop = () => {
      tickCounter += 1;
      // 0.5x slow motion playback
      if (tickCounter % 3 === 0) {
        idx = (idx + 1) % frames.length;
      }
      renderFrame(frames[idx]);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [frames, track, carId, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={180}
      aria-label="Slow motion crash replay"
      className="w-full h-full object-cover rounded-2xl border border-white/15 bg-[#111111]"
    />
  );
};
