import type { NatalChart } from '../../astro/chart';
import type { ZodiacSystem } from '../../astro/sky';
import { t, type StringKey } from '../../i18n/strings';
import { formatDegreeInSign } from '../../lib/degrees';
import { signGlyph } from '../../lib/signs';
import type { SkySelection } from '../sky/types';

/** Props for {@link SignatureCards}. */
export interface SignatureCardsProps {
  natal: NatalChart;
  onPick: (selection: SkySelection, zodiac: ZodiacSystem) => void;
  onHover: (ids: readonly string[] | null) => void;
}

interface Item {
  key: string;
  label: StringKey;
  text: StringKey;
  glyph: string;
  value: string;
  sign: Parameters<typeof signGlyph>[0];
  target: SkySelection;
  id: string;
}

function columns(natal: NatalChart): { tradition: StringKey; sub: StringKey; zodiac: ZodiacSystem; items: Item[] }[] {
  const ws = natal.western.planets.find((p) => p.id === 'Sun');
  const wm = natal.western.planets.find((p) => p.id === 'Moon');
  const vm = natal.vedic.planets.find((p) => p.id === 'Moon');
  const asc = natal.western.ascendant;
  const lagna = natal.vedic.lagna;
  if (!ws || !wm || !vm) return [];
  const sunT: SkySelection = { kind: 'body', id: 'Sun' };
  const moonT: SkySelection = { kind: 'body', id: 'Moon' };
  const ascT: SkySelection = { kind: 'asc' };
  return [
    {
      tradition: 'sigWestern',
      sub: 'sigWesternSub',
      zodiac: 'tropical',
      items: [
        { key: 'sun', label: 'sigSunSign', text: 'sigSunText', glyph: '☉', value: `${ws.sign} ${formatDegreeInSign(ws.degree)}`, sign: ws.sign, target: sunT, id: 'Sun' },
        { key: 'moon', label: 'sigMoonSign', text: 'sigMoonText', glyph: '☽', value: `${wm.sign} ${formatDegreeInSign(wm.degree)}`, sign: wm.sign, target: moonT, id: 'Moon' },
        { key: 'rising', label: 'sigRising', text: 'sigRisingText', glyph: '↑', value: `${asc.sign} ${formatDegreeInSign(asc.degree)}`, sign: asc.sign, target: ascT, id: 'ASC' },
      ],
    },
    {
      tradition: 'sigVedic',
      sub: 'sigVedicSub',
      zodiac: 'sidereal',
      items: [
        { key: 'lagna', label: 'sigLagna', text: 'sigLagnaText', glyph: '↑', value: `${lagna.sign} ${formatDegreeInSign(lagna.degree)}`, sign: lagna.sign, target: ascT, id: 'ASC' },
        { key: 'rashi', label: 'sigRashi', text: 'sigRashiText', glyph: '☽', value: vm.sign, sign: vm.sign, target: moonT, id: 'Moon' },
        { key: 'nak', label: 'sigNakshatra', text: 'sigNakshatraText', glyph: '✦', value: t('sigNakshatraValue', { name: vm.nakshatra.name, pada: vm.nakshatra.pada }), sign: vm.sign, target: moonT, id: 'Moon' },
      ],
    },
  ];
}

/** One placement button: glyph, label, sign + degree, and its plain explanation. */
function SignatureItem({ item: it, tradition, onPick, onHover }: { item: Item; tradition: string; onPick: () => void; onHover: (ids: readonly string[] | null) => void }) {
  return (
    <li>
      <button
        type="button"
        className="sig-item"
        aria-label={t('sigAria', { tradition, label: t(it.label), value: it.value, text: t(it.text) })}
        onClick={onPick}
        onPointerEnter={() => onHover([it.id])}
        onPointerLeave={() => onHover(null)}
        onFocus={() => onHover([it.id])}
        onBlur={() => onHover(null)}
      >
        <span className="sig-item-glyph glyph" aria-hidden="true">
          {it.glyph}
        </span>
        <span className="sig-item-body">
          <span className="sig-item-top">
            <span className="sig-item-label">{t(it.label)}</span>
            <span className="sig-item-value">
              <span className="glyph">{signGlyph(it.sign)}</span> {it.value}
            </span>
          </span>
          <span className="sig-item-text">{t(it.text)}</span>
        </span>
      </button>
    </li>
  );
}

/** "Your sky signature": Western and Vedic placements side by side with plain explanations, plus why they differ. */
export function SignatureCards({ natal, onPick, onHover }: SignatureCardsProps) {
  const cols = columns(natal);
  const wSun = natal.western.planets.find((p) => p.id === 'Sun')?.sign ?? '';
  const vSun = natal.vedic.planets.find((p) => p.id === 'Sun')?.sign ?? '';
  return (
    <section className="signature" aria-labelledby="sig-title">
      <h2 className="sig-title" id="sig-title">
        {t('sigTitle')}
      </h2>
      <p className="sig-lede">{t('sigLede')}</p>
      <div className="sig-cols">
        {cols.map((col) => (
          <div key={col.tradition} className="sig-col">
            <p className="sig-col-head">
              <span className="sig-col-title">{t(col.tradition)}</span>
              <span className="sig-col-sub">{t(col.sub)}</span>
            </p>
            <ul className="sig-list">
              {col.items.map((it) => (
                <SignatureItem key={it.key} item={it} tradition={t(col.tradition)} onPick={() => onPick(it.target, col.zodiac)} onHover={onHover} />
              ))}
            </ul>
          </div>
        ))}
        <p className="sig-why">{t('sigWhy', { deg: natal.vedic.ayanamsa.toFixed(1), west: wSun, vedic: vSun })}</p>
      </div>
    </section>
  );
}
