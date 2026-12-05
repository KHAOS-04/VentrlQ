import logomark from '../../assets/logomark.png';

/**
 * VentrIQ logomark: the team's "V" monogram with a teal ECG pulse (transparent PNG, src/assets/logomark.png;
 * full-size source in brand/). Drawn for dark backgrounds: the left stroke is near-white.
 * `size` is the rendered height in px; width follows the mark's proportions (about 1.21 : 1).
 * Decorative here because it always sits next to the "VentrIQ" wordmark or a labelled link.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <img
      src={logomark}
      alt=""
      aria-hidden="true"
      width={Math.round(size * 1.212)}
      height={size}
      decoding="async"
      draggable={false}
      style={{ display: 'block', width: 'auto', height: size, flex: 'none' }}
    />
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className} style={{ fontFamily: 'var(--font-logo)', fontWeight: 800, letterSpacing: '-0.02em' }}>
      Ventr<span style={{ color: 'var(--color-teal)' }}>IQ</span>
    </span>
  );
}
