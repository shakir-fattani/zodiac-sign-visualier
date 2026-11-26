import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import { initialMomentState, momentReducer, type MomentAction, type MomentState } from './momentReducer';

interface MomentContextValue {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
}

const MomentContext = createContext<MomentContextValue | null>(null);

/** Props for {@link MomentProvider}. */
export interface MomentProviderProps {
  /** Birth instant (ms since epoch). Changing it re-initialises the moment state. */
  birthMs: number;
  /** Birth IANA zone. */
  zone: string;
  children: ReactNode;
}

/** Owns the shared selected-moment state for one natal chart. */
export function MomentProvider({ birthMs, zone, children }: MomentProviderProps) {
  const [state, dispatch] = useReducer(momentReducer, undefined, () => initialMomentState(birthMs, zone, Date.now()));
  useEffect(() => {
    dispatch({ type: 'init', birthMs, zone, nowMs: Date.now() });
  }, [birthMs, zone]);
  return <MomentContext.Provider value={{ state, dispatch }}>{children}</MomentContext.Provider>;
}

/** Reads the shared moment state; throws when used outside a MomentProvider. */
export function useMoment(): MomentContextValue {
  const ctx = useContext(MomentContext);
  if (!ctx) throw new Error('useMoment must be used inside <MomentProvider>');
  return ctx;
}
