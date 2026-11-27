import { signNameOf } from '../../astro/angles';
import { moonPhaseWord } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import type { LiveNote as LiveNoteData } from '../../lib/liveNotes';
import { moonPhaseName } from '../../lib/skyWords';

/** Text of a live note (Moon in your Rashi, Sade Sati, a return, or the Moon phase). */
export function liveNoteText(note: LiveNoteData): string {
  switch (note.kind) {
    case 'moonInRashi':
      return t('noteMoonInRashi', { sign: signNameOf(note.sign) });
    case 'sunInSunSign':
      return t('noteSunInSunSign', { sign: signNameOf(note.sign) });
    case 'sadeSati': {
      const key = note.phase === 'rising' ? 'noteSadeSatiRising' : note.phase === 'peak' ? 'noteSadeSatiPeak' : 'noteSadeSatiSetting';
      return t(key, { sign: signNameOf(note.saturnSign) });
    }
    case 'jupiterReturn':
      return t('noteJupiterReturn', { sign: signNameOf(note.sign) });
    case 'saturnReturn':
      return t('noteSaturnReturn', { sign: signNameOf(note.sign) });
    default: {
      const phase = moonPhaseWord(moonPhaseName(note.phaseAngle));
      const lit = Math.round(note.lit * 100);
      if (note.tropicalSign === note.siderealSign) return t('noteMoonPhase', { phase, lit, sign: signNameOf(note.siderealSign) });
      return t('noteMoonPhaseTwo', { phase, lit, trop: signNameOf(note.tropicalSign), sid: signNameOf(note.siderealSign) });
    }
  }
}

/** One plain-language note about the selected moment. */
export function LiveNote({ note }: { note: LiveNoteData }) {
  return <p className="live-note">{liveNoteText(note)}</p>;
}
