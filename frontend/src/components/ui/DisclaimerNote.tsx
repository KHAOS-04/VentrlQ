import { Link } from 'react-router-dom';
import s from './ui.module.css';
import { DISCLAIMER_FULL, DISCLAIMER_SHORT } from '../../config/content';

const Icon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 2 3.5 4.6v5c0 4 2.8 7 6.5 8.4 3.7-1.4 6.5-4.4 6.5-8.4v-5z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M10 6.5v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="10" cy="13.4" r="0.9" fill="currentColor" />
  </svg>
);

/** Short or full educational-use disclaimer from one constant (briefer E.4). */
export function DisclaimerNote({ variant = 'short', dark = false }: { variant?: 'short' | 'full'; dark?: boolean }) {
  if (variant === 'full') {
    return (
      <div className={`${s.disclaimer} ${dark ? s.disclaimerDark : ''}`} role="note" aria-label="Educational-use disclaimer">
        <Icon />
        <p className={dark ? undefined : s.disclaimerFull}>{DISCLAIMER_FULL}</p>
      </div>
    );
  }
  return (
    <div className={`${s.disclaimer} ${dark ? s.disclaimerDark : ''}`} role="note" aria-label="Educational-use disclaimer">
      <Icon />
      <p>
        {DISCLAIMER_SHORT}{' '}
        <Link className="text-link" to="/about#disclaimer">
          Read the full disclaimer
        </Link>
      </p>
    </div>
  );
}
