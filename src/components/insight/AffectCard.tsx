import { signNameOf } from '../../astro/angles';
import type { Influence, InfluenceRules, InfluenceSystem, SignInfluence } from '../../astro/influence';
import type { ZodiacSystem } from '../../astro/sky';
import { t } from '../../i18n/strings';
import type { FocusRole } from '../../lib/focusSign';
import { nodeGlyph, planetGlyph } from '../../lib/planetGlyphs';
import { bodyColor, inkFor } from '../../lib/skyPalette';
import { IngressChip } from '../timeline/IngressChip';
import { RadioPills } from '../ui/RadioPills';
import { influenceSentence, influenceSummary } from './influenceCopy';
import { LiveNote } from './LiveNote';
import type { LiveNote as LiveNoteData } from '../../lib/liveNotes';
import { ToneTag } from './ToneTag';

/** Props for {@link AffectCard}. */
export interface AffectCardProps {
  influence: SignInfluence;
  system: InfluenceSystem;
  rules: InfluenceRules;
  role: FocusRole;
  zodiac: ZodiacSystem;
  zone: string;
  nextJupiter: number | null | undefined;
  nextSaturn: number | null | undefined;
  note: LiveNoteData | undefined;
  onSystem: (s: InfluenceSystem) => void;
  onJump: (ms: number, label: string) => void;
}

const ROLE_KEY = {
  mine: { sidereal: 'roleMineSidereal', tropical: 'roleMineTropical' },
  rising: { sidereal: 'roleRisingSidereal', tropical: 'roleRisingTropical' },
  picked: { sidereal: 'rolePicked', tropical: 'rolePicked' },
} as const;

/** Props for {@link AffectGroup}. */
interface AffectGroupProps {
  kind: string;
  title: string;
  items: readonly Influence[];
  empty: string;
  focusIdx: number;
  system: InfluenceSystem;
  rules: InfluenceRules;
}

/** One list of influences (in the sign, or aspecting it), each with a plain sentence and a tone tag. */
function AffectGroup({ kind, title, items, empty, focusIdx, system, rules }: AffectGroupProps) {
  return (
    <div className="affect-group">
      <p className="affect-k">
        <span className={`line-key line-key--${kind}`} aria-hidden="true" />
        {title}
      </p>
      {items.length === 0 ? (
        <p className="affect-empty">{empty}</p>
      ) : (
        <ul className="affect-list">
          {items.map((inf) => {
            const copy = influenceSentence(inf, focusIdx, system, rules);
            const color = bodyColor(inf.body);
            return (
              <li key={`${inf.body}-${inf.kind}-${inf.count}`} className="affect-item">
                <span className="affect-glyph glyph" aria-hidden="true" style={{ background: color, color: inkFor(color) }}>
                  {inf.body === 'Rahu' || inf.body === 'Ketu' ? nodeGlyph(inf.body) : planetGlyph(inf.body)}
                </span>
                <span className="affect-body">
                  <span className="affect-what">{copy.title}</span>
                  <span className="affect-detail">{copy.detail}</span>
                </span>
                <ToneTag tone={inf.tone} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** "How {sign} is affected right now": overall tone, who's in it, who aspects it, next ingresses and the rule. */
export function AffectCard(p: AffectCardProps) {
  const { influence, system, rules } = p;
  const sign = signNameOf(influence.signIndex);
  const groups = [
    { kind: 'occupy', title: t('groupOccupy', { sign }), items: influence.influences.filter((i) => i.kind === 'occupies'), empty: t('emptyOccupy') },
    { kind: 'aspect', title: system === 'vedic' ? t('groupDrishti') : t('groupAspect'), items: influence.influences.filter((i) => i.kind !== 'occupies'), empty: t('emptyAspect') },
  ];
  return (
    <section className="affect" id="affect" aria-labelledby="affect-title" tabIndex={-1}>
      <div className="affect-head">
        <div>
          <p className="affect-role">{t(ROLE_KEY[p.role][p.zodiac])}</p>
          <h2 className="affect-title" id="affect-title">
            {t('affectTitle', { sign })}
          </h2>
        </div>
        <RadioPills
          label={t('methodLegend')}
          value={system}
          onChange={p.onSystem}
          options={[
            { value: 'vedic', label: t('methodVedic') },
            { value: 'western', label: t('methodWestern') },
          ]}
        />
      </div>
      <div className={`affect-overall affect-overall--${influence.tone}`}>
        <ToneTag tone={influence.tone} size="lg" />
        <span className="affect-summary">{influenceSummary(influence)}</span>
      </div>
      {groups.map((g) => (
        <AffectGroup key={g.kind} kind={g.kind} title={g.title} items={g.items} empty={g.empty} focusIdx={influence.signIndex} system={system} rules={rules} />
      ))}
      <div className="affect-jumps moments-row">
        <IngressChip body="Jupiter" sign={sign} ms={p.nextJupiter} zone={p.zone} onJump={p.onJump} />
        <IngressChip body="Saturn" sign={sign} ms={p.nextSaturn} zone={p.zone} onJump={p.onJump} />
      </div>
      <p className="affect-legend">
        <span className="line-key line-key--occupy" aria-hidden="true" /> {t('legendSolid')} · <span className="line-key line-key--aspect" aria-hidden="true" /> {t('legendDashed')} {t('legendRule')}
      </p>
      {p.note ? <LiveNote note={p.note} /> : null}
    </section>
  );
}
