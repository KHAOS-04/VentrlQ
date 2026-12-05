import { useEffect, useState } from 'react';
import s from '../ui/ui.module.css';
import { useModelCardState } from '../../hooks/ModelCardProvider';
import { devMockState } from '../../state/devMock';

/**
 * Loud, persistent marker whenever anything on screen comes from development stand-ins
 * (placeholder model card or the mock API). It can never appear in a production build
 * that uses the real model_card.json and backend.
 */
export function DevBanner() {
  const card = useModelCardState();
  const [mockApi, setMockApi] = useState(devMockState.get());
  useEffect(() => devMockState.subscribe(() => setMockApi(devMockState.get())), []);

  const fixture = card.status === 'ready' && card.isFixture;
  if (!fixture && !mockApi) return null;
  const parts = [fixture && 'placeholder model card', mockApi && 'mock prediction API'].filter(Boolean).join(' and ');
  return (
    <div className={s.devBanner} role="note">
      <strong>Development data</strong>
      <span>This page is using a {parts}. Numbers and predictions shown are not real results.</span>
    </div>
  );
}
