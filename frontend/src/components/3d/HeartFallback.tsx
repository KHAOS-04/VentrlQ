import { useSyncExternalStore } from 'react';
import { heartStore } from '../../state/heartStore';

/**
 * Static line illustration of the VentrIQ heart, used when WebGL is unavailable.
 * It follows the same placement as the 3D heart so page compositions still hold.
 */
export function HeartFallback({ visible }: { visible: boolean }) {
  const x = useSyncExternalStore(
    (cb) => heartStore.subscribe(cb),
    () => heartStore.target.x,
  );
  return (
    <div
      className="heart-fallback"
      style={{ opacity: visible ? 1 : 0, transform: `translateX(${x * 50}vw)` }}
    >
      <HeartIllustration />
    </div>
  );
}

export function HeartIllustration({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 440" role="img" aria-label="Line illustration of the VentrIQ heart">
      <defs>
        <radialGradient id="vq-hf-body" cx="45%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#327FA0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1D4262" stopOpacity="0.9" />
        </radialGradient>
      </defs>
      {/* Great vessels */}
      <path d="M182 150 C176 90 196 60 236 58 C276 58 292 92 288 140" fill="none" stroke="#327FA0" strokeWidth="26" strokeLinecap="round" opacity="0.9" />
      <path d="M200 70 L196 28 M226 62 L228 22 M252 64 L262 26" stroke="#327FA0" strokeWidth="9" strokeLinecap="round" />
      <path d="M232 170 C238 128 262 112 300 112" fill="none" stroke="#2c6e97" strokeWidth="22" strokeLinecap="round" />
      <path d="M134 168 L132 84" stroke="#2c6e97" strokeWidth="18" strokeLinecap="round" />
      {/* Body */}
      <path
        d="M120 170 C96 210 104 280 160 336 C200 374 250 404 286 408 C304 384 318 330 318 270 C318 212 300 168 262 152 C224 138 150 128 120 170 Z"
        fill="url(#vq-hf-body)"
        stroke="#69D5CC"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
      {/* Grooves and scan contours */}
      <path d="M236 168 C228 230 248 320 284 404" fill="none" stroke="#69D5CC" strokeOpacity="0.6" strokeWidth="2" />
      <path d="M122 186 C180 204 260 204 314 214" fill="none" stroke="#69D5CC" strokeOpacity="0.35" strokeWidth="1.5" />
      {[240, 280, 320, 360].map((y, i) => (
        <path
          key={y}
          d={`M${118 + i * 12} ${y} C${180} ${y + 14} ${260} ${y + 14} ${318 - i * 8} ${y - 6}`}
          fill="none"
          stroke="#69D5CC"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}
