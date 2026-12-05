import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadModelCard } from '../services/modelCardService';
import type { ModelCard, ModelCardState } from '../types/modelCard';

const Ctx = createContext<ModelCardState>({ status: 'loading' });

export function ModelCardProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ModelCardState>({ status: 'loading' });
  useEffect(() => {
    let live = true;
    loadModelCard().then((s) => live && setState(s));
    return () => {
      live = false;
    };
  }, []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export function useModelCardState() {
  return useContext(Ctx);
}

export function useModelCard(): ModelCard | null {
  const s = useContext(Ctx);
  return s.status === 'ready' ? s.card : null;
}
