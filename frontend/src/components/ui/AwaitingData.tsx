import type { ReactNode } from 'react';
import s from './ui.module.css';
import { useModelCardState } from '../../hooks/ModelCardProvider';

/**
 * Honest placeholder shown wherever a value must come from model_card.json and the file
 * is not there yet (or fails validation). Nothing is ever filled in by hand.
 */
export function AwaitingData({ what, dark = false, children }: { what: string; dark?: boolean; children?: ReactNode }) {
  const state = useModelCardState();
  const problems = state.status === 'invalid' ? state.problems : [];
  return (
    <div className={`${s.awaiting} ${dark ? s.awaitingDark : ''}`} role="status">
      <p className={s.awaitingTitle}>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M10 6v4.5l3 1.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {state.status === 'loading'
          ? 'Loading model results…'
          : state.status === 'invalid'
            ? `${what} can’t be shown: model_card.json needs fixing`
            : `${what} will appear once the final notebook exports its results`}
      </p>
      {state.status === 'missing' && (
        <p>
          These values come only from <code>model_card.json</code>, produced by the team’s final notebook. VentrIQ
          never shows sample or estimated numbers in their place.
        </p>
      )}
      {problems.length > 0 && (
        <ul className={s.problems}>
          {problems.slice(0, 6).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}
