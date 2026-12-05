import { forwardRef, type ReactNode } from 'react';
import s from './ui.module.css';

type Tone = 'error' | 'warning' | 'info' | 'success';

const ICONS: Record<Tone, ReactNode> = {
  error: (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 5.8v5.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="10" cy="14" r="1" fill="currentColor" />
    </svg>
  ),
  warning: (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.8 18 16.6H2z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M10 8v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="10" cy="14.3" r="0.9" fill="currentColor" />
    </svg>
  ),
  info: (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 9v5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="10" cy="6.3" r="1" fill="currentColor" />
    </svg>
  ),
  success: (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="m6.5 10.2 2.4 2.4 4.6-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

interface Props {
  tone: Tone;
  title?: string;
  children?: ReactNode;
  role?: 'alert' | 'status';
  action?: ReactNode;
  className?: string;
}

export const Alert = forwardRef<HTMLDivElement, Props>(function Alert(
  { tone, title, children, role, action, className },
  ref,
) {
  return (
    <div ref={ref} className={`${s.alert} ${s[`alert_${tone}`]} ${className ?? ''}`} role={role} tabIndex={-1}>
      {ICONS[tone]}
      <div className={s.alertBody}>
        {title && <p className={s.alertTitle}>{title}</p>}
        {children}
      </div>
      {action}
    </div>
  );
});
