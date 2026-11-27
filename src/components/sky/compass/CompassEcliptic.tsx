import { signNameOf } from '../../../astro/angles';
import { t } from '../../../i18n/strings';
import type { CompassScene, SignLabel } from '../../../lib/compassScene';
import { planetGlyph } from '../../../lib/planetGlyphs';
import { signGlyph } from '../../../lib/signs';

/** Props for {@link CompassEcliptic}. */
export interface CompassEclipticProps {
  scene: CompassScene;
  focusIdx: number;
  risingIdx: number;
  /** Tooltips for the natal Sun / Moon / ASC marks. */
  natalTitles: Readonly<Record<'Sun' | 'Moon' | 'ASC', string>>;
  k: number;
}

/** The ecliptic, sign marks, the focus arc and rising outline, and natal degree marks. Decorative for AT. */
export function CompassEcliptic({ scene, focusIdx, risingIdx, natalTitles, k }: CompassEclipticProps) {
  const fs = Math.min(k, 1.9);
  return (
    <g className="sky-ecliptic">
      <g aria-hidden="true">
        {scene.risingArc.paths.map((pts, i) => (
          <g key={`r${i}`}>
            <polyline points={pts} className="rising-outer" />
            <polyline points={pts} className="rising-inner" />
          </g>
        ))}
        {scene.focusArc.above.map((pts, i) => (
          <g key={`f${i}`}>
            <polyline points={pts} className="focus-glow" filter="url(#soft-blur)" />
            <polyline points={pts} className="focus-arc" />
          </g>
        ))}
        {scene.focusArc.below.map((pts, i) => (
          <polyline key={`fb${i}`} points={pts} className="focus-below" />
        ))}
        {scene.eclipticBelow.map((pts, i) => (
          <polyline key={`eb${i}`} points={pts} className="ecl-below" />
        ))}
        {scene.eclipticAbove.map((pts, i) => (
          <polyline key={`ea${i}`} points={pts} className="ecl-above" />
        ))}
        <path d={scene.boundaryTicks} className="ecl-ticks" />
        {scene.signGlyphs.map((g) => (
          <text
            key={g.signIndex}
            x={g.x}
            y={g.y}
            fontSize={(g.signIndex === focusIdx ? 17 : 13) * k}
            textAnchor="middle"
            dominantBaseline="central"
            className={`glyph ecl-sign${g.below ? ' is-below' : ''}${g.signIndex === focusIdx ? ' is-focus' : ''}`}
          >
            {signGlyph(signNameOf(g.signIndex))}
          </text>
        ))}
      </g>
      <NatalMarks marks={scene.natalMarks} titles={natalTitles} k={k} />
      <SignPill label={scene.focusArc.label} text={`${signGlyph(signNameOf(focusIdx))} ${signNameOf(focusIdx).toUpperCase()}${focusIdx === risingIdx ? ' ↑' : ''}${scene.focusArc.label.hidden ? ` ${t('focusBelowSuffix')}` : ''}`} fs={fs} variant="focus" />
      {focusIdx !== risingIdx ? <SignPill label={scene.risingArc.label} text={`↑ ${signNameOf(risingIdx).toUpperCase()}`} fs={fs} variant="rising" /> : null}
    </g>
  );
}

/** Your birth Sun / Moon / ASC degrees marked on tonight's ecliptic (diamond + glyph, with a tooltip). */
function NatalMarks({ marks, titles, k }: { marks: CompassScene['natalMarks']; titles: CompassEclipticProps['natalTitles']; k: number }) {
  return (
    <>
      {marks.map((m) => (
        <g key={m.id} className="natal-mark" transform={`translate(${m.x.toFixed(1)},${m.y.toFixed(1)}) scale(${Math.min(k, 2).toFixed(2)})`}>
          <title>{titles[m.id]}</title>
          <path d="M0,-5L5,0L0,5L-5,0Z" />
          <text x={7} y={-6} className="glyph">
            {m.id === 'ASC' ? '↑' : planetGlyph(m.id)}
          </text>
        </g>
      ))}
    </>
  );
}

interface SignPillProps {
  label: SignLabel;
  text: string;
  fs: number;
  variant: 'focus' | 'rising';
}

function SignPill({ label, text, fs, variant }: SignPillProps) {
  const size = 10 * fs;
  const w = text.length * size * 0.6 + size * 1.2;
  const h = size * 1.8;
  return (
    <g className={`sign-pill sign-pill--${variant}`} transform={`translate(${label.x.toFixed(1)},${label.y.toFixed(1)})`} aria-hidden="true">
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} />
      <text fontSize={size} textAnchor="middle" dominantBaseline="central" className="glyph-mixed">
        {text}
      </text>
    </g>
  );
}
