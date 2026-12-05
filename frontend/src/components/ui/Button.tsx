import { forwardRef, useRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import s from './ui.module.css';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'primaryDark' | 'secondary' | 'secondaryDark' | 'ghost';

interface Common {
  variant?: Variant;
  size?: 'default' | 'small';
  /** Subtle cursor attraction, for primary CTAs only. */
  magnetic?: boolean;
  arrow?: boolean;
  loading?: boolean;
  children: ReactNode;
  className?: string;
}

function classes({ variant = 'primary', size = 'default', className }: Common) {
  return [s.button, s[variant], size === 'small' ? s.small : '', className ?? ''].join(' ');
}

const Arrow = () => (
  <svg className={s.arrow} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Tracks the pointer for the soft highlight and, optionally, a few pixels of magnetic pull. */
function useMagnet(enabled: boolean) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });
  const active = enabled && !reduced;
  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
    if (!active) return;
    x.set(((e.clientX - r.left) / r.width - 0.5) * 8);
    y.set(((e.clientY - r.top) / r.height - 0.5) * 6);
  };
  const onLeave = () => {
    x.set(0);
    y.set(0);
  };
  return { style: active ? { x: sx, y: sy } : undefined, onMouseMove: onMove, onMouseLeave: onLeave };
}

const MotionLink = motion.create(Link);

export function ButtonLink({ to, variant, size, magnetic, arrow, children, className, ...rest }: Common & LinkProps) {
  const m = useMagnet(!!magnetic);
  return (
    <MotionLink
      to={to}
      className={classes({ variant, size, className, children })}
      {...m}
      {...(rest as object)}
    >
      <span>{children}</span>
      {arrow && <Arrow />}
    </MotionLink>
  );
}

type ButtonProps = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, magnetic, arrow, loading, children, className, disabled, type = 'button', ...rest },
  ref,
) {
  const m = useMagnet(!!magnetic);
  const local = useRef<HTMLButtonElement | null>(null);
  return (
    <motion.button
      ref={(el) => {
        local.current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) ref.current = el;
      }}
      type={type}
      className={classes({ variant, size, className, children })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...m}
      {...(rest as object)}
    >
      {loading && <Spinner />}
      <span>{children}</span>
      {arrow && !loading && <Arrow />}
    </motion.button>
  );
});
