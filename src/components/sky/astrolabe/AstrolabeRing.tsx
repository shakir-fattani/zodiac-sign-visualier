import { SIGNS, signNameOf } from '../../../astro/angles';
import { t } from '../../../i18n/strings';
import { ASTRO_R, ringTicksPath, signSectorPath, type AstrolabeScene } from '../../../lib/astrolabeScene';
import { formatDegreeInSign } from '../../../lib/degrees';
import { signGlyph } from '../../../lib/signs';
import { SIGN_ELEMENTS, signColor } from '../../../lib/skyPalette';

const TICKS = ringTicksPath();
const SECTORS = SIGNS.map((_, i) => signSectorPath(i, ASTRO_R.band, ASTRO_R.out));

/** Props for {@link AstrolabeRing}. */
export interface AstrolabeRingProps {
  scene: AstrolabeScene;
  rotationDeg: number;
  skyColor: string;
  focusIdx: number;
  risingIdx: number;
  k: number;
  zodiacWord: string;
}

/** "RISING NOW · {sign} · {deg} · Lagna" in the centre of the dial. */
function AstrolabeCenter({ sign, deg, k, zodiacWord }: { sign: string; deg: number; k: number; zodiacWord: string }) {
  return (
    <g className="astro-center">
      <text y={-30} fontSize={Math.min(18, Math.max(9, 9 * k))} textAnchor="middle" className="astro-c-kicker">
        {t('risingNow')}
      </text>
      <text y={8} fontSize={Math.min(52, Math.max(30, 30 * k))} textAnchor="middle" className="astro-c-sign">
        {sign}
      </text>
      <text y={14 + 20 * k} fontSize={Math.min(22, Math.max(11, 11 * k))} textAnchor="middle" className="astro-c-deg">
        {`${formatDegreeInSign(deg)} · ${zodiacWord}`}
      </text>
    </g>
  );
}

/** Rim, horizon halves, the rotating zodiac ring (focus sector filled, rising sector dashed) and the centre readout. */
export function AstrolabeRing({ scene, rotationDeg, skyColor, focusIdx, risingIdx, k, zodiacWord }: AstrolabeRingProps) {
  const ascSign = signNameOf(Math.floor(scene.asc / 30));
  const deg = scene.asc % 30;
  const showNames = k < 1.45;
  return (
    <g aria-hidden="true">
      <circle r={ASTRO_R.rim} className="astro-rim" />
      <g transform={`rotate(${-rotationDeg})`}>
        <path d={`M${-ASTRO_R.band},0A${ASTRO_R.band},${ASTRO_R.band} 0 0 1 ${ASTRO_R.band},0Z`} style={{ fill: skyColor }} className="astro-upper" />
        <path d={`M${-ASTRO_R.band},0A${ASTRO_R.band},${ASTRO_R.band} 0 0 0 ${ASTRO_R.band},0Z`} className="astro-lower" />
        <line x1={-ASTRO_R.out} y1={0} x2={ASTRO_R.out} y2={0} className="astro-hline" />
        <text y={-ASTRO_R.natal - 22} fontSize={8.5 * k} textAnchor="middle" transform={`rotate(${rotationDeg} 0 ${-ASTRO_R.natal - 22})`} className="astro-half-label astro-half-label--sky">
          {t('aboveHorizonLabel')}
        </text>
        <text y={ASTRO_R.natal + 30} fontSize={8.5 * k} textAnchor="middle" transform={`rotate(${rotationDeg} 0 ${ASTRO_R.natal + 30})`} className="astro-half-label">
          {t('belowHorizonBand')}
        </text>
      </g>
      <circle r={ASTRO_R.natal} className="astro-natal-ring" />
      <circle r={ASTRO_R.inner} className="astro-inner" />
      <g transform={`rotate(${scene.ringRotation.toFixed(2)})`}>
        {SECTORS.map((d, i) => (
          <path key={SIGNS[i]} d={d} fill={signColor(i)} className={`astro-sector${i === focusIdx ? ' is-focus' : ''}${i === risingIdx ? ' is-rising' : ''}`}>
            <title>{`${SIGNS[i]} (${SIGN_ELEMENTS[i]})`}</title>
          </path>
        ))}
        <path d={TICKS} className="astro-ticks" />
      </g>
      {scene.signs.map((s) => {
        const focus = s.signIndex === focusIdx;
        const rising = s.signIndex === risingIdx;
        const name = signNameOf(s.signIndex);
        const label = focus ? `${name.toUpperCase()}${rising ? ' ↑' : ''}` : rising ? `↑ ${name.slice(0, 3).toUpperCase()}` : name.slice(0, 3).toUpperCase();
        return (
          <g key={s.signIndex}>
            <text x={s.glyph.x} y={s.glyph.y} fontSize={Math.min(30, Math.max(16, 16 * k))} textAnchor="middle" dominantBaseline="central" className={`glyph astro-sign${focus ? ' is-focus' : ''}`}>
              {signGlyph(name)}
            </text>
            {showNames || focus || rising ? (
              <text x={s.name.x} y={s.name.y} fontSize={(focus ? 9.5 : 7.5) * k} textAnchor="middle" dominantBaseline="central" className={`astro-sign-name${focus ? ' is-focus' : ''}${rising ? ' is-rising' : ''}`}>
                {label}
              </text>
            ) : null}
          </g>
        );
      })}
      <AstrolabeCenter sign={ascSign} deg={deg} k={k} zodiacWord={zodiacWord} />
    </g>
  );
}
