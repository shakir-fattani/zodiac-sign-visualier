import { useEffect, useState, type RefObject } from 'react';

/** Theme colours a canvas needs (read from CSS custom properties). */
export interface CanvasColors {
  ink: string;
  muted: string;
  faint: string;
  accent: string;
  accent2: string;
  surface: string;
  surface2: string;
  lived: string;
  out: string;
  today: string;
  knob: string;
  knobInk: string;
  future: string;
}

const FALLBACK: CanvasColors = {
  ink: '#1a1d30',
  muted: '#5a5d70',
  faint: 'rgba(26,29,48,0.16)',
  accent: '#8a5a12',
  accent2: '#3b4aa0',
  surface: '#fbf8f1',
  surface2: '#ebe4d4',
  lived: 'rgba(138,90,18,0.1)',
  out: 'rgba(26,29,48,0.06)',
  today: '#b8452c',
  knob: '#c98a1b',
  knobInk: '#2a1a00',
  future: 'rgba(59,74,160,0.1)',
};

function read(el: Element): CanvasColors {
  const cs = getComputedStyle(el);
  const v = (name: string, fb: string): string => cs.getPropertyValue(name).trim() || fb;
  return {
    ink: v('--text', FALLBACK.ink),
    muted: v('--text-muted', FALLBACK.muted),
    faint: v('--rule', FALLBACK.faint),
    accent: v('--secondary', FALLBACK.accent),
    accent2: v('--accent', FALLBACK.accent2),
    surface: v('--surface', FALLBACK.surface),
    surface2: v('--surface-2', FALLBACK.surface2),
    lived: v('--lived', FALLBACK.lived),
    out: v('--out-of-life', FALLBACK.out),
    today: v('--today', FALLBACK.today),
    knob: v('--knob', FALLBACK.knob),
    knobInk: v('--knob-ink', FALLBACK.knobInk),
    future: v('--future', FALLBACK.future),
  };
}

/** Theme colours for canvases, re-read when the theme attribute or the system colour scheme changes. */
export function useCanvasColors(ref: RefObject<Element | null>): CanvasColors {
  const [colors, setColors] = useState<CanvasColors>(FALLBACK);
  useEffect(() => {
    const update = (): void => {
      if (ref.current) setColors(read(ref.current));
    };
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', update);
    return () => {
      mo.disconnect();
      mq.removeEventListener('change', update);
    };
  }, [ref]);
  return colors;
}
