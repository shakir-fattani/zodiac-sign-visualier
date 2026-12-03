import { useId, useState } from 'react';
import { DEFAULT_FORECAST_MONTHS, MAX_FORECAST_MONTHS } from '../../astro/limits';
import { randomExampleFields } from '../../lib/exampleBirth';
import { zoneForLocation } from '../../astro/zone';
import { t } from '../../i18n/strings';
import {
  type BirthFormFields,
  type BirthFormErrors,
  type SystemMode,
  type TimeMode,
} from '../../lib/birthInput';
import type { NodeType } from '../../astro/nodes';
import type { City } from '../../lib/cities';
import { CityCombobox } from './CityCombobox';
import { cityLabel } from '../../lib/cities';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Button } from '../ui/Button';
import { FieldError } from '../ui/FieldError';
import { usePlaceResolution } from '../../hooks/usePlaceResolution';

interface BirthFormProps {
  errors: BirthFormErrors;
  submitError: string | null;
  computing?: boolean;
  onSubmit: (fields: BirthFormFields) => void;
  systemMode: SystemMode;
  onSystemModeChange: (mode: SystemMode) => void;
}

const TIME_MODES: { value: TimeMode; label: string }[] = [
  { value: 'exact', label: t('timeExact') },
  { value: 'unknown', label: t('timeUnknown') },
  { value: 'range', label: t('timeRange') },
];

const SYSTEM_MODES: { value: SystemMode; label: string }[] = [
  { value: 'western', label: t('systemWestern') },
  { value: 'vedic', label: t('systemVedic') },
  { value: 'both', label: t('systemBoth') },
];

const NODE_OPTIONS: { value: NodeType; label: string }[] = [
  { value: 'mean', label: t('nodeMean') },
  { value: 'true', label: t('nodeTrue') },
];

function emptyFields(): BirthFormFields {
  return {
    date: '',
    timeMode: 'exact',
    time: '',
    timeFrom: '',
    timeTo: '',
    latitude: '',
    longitude: '',
    zone: '',
    placeLabel: '',
    forecastMonths: DEFAULT_FORECAST_MONTHS,
    systemMode: 'both',
    nodeType: 'mean',
  };
}

function errorMessage(key: string | undefined): string | undefined {
  if (!key) return undefined;
  if (key === 'before') return t('rangeEndAfterStart');
  return t('fieldRequired');
}

export function BirthForm({ errors, submitError, computing, onSubmit, systemMode, onSystemModeChange }: BirthFormProps) {
  const [fields, setFields] = useState<BirthFormFields>(emptyFields);
  const [coordsOpen, setCoordsOpen] = useState(false);
  const formId = useId();
  const place = usePlaceResolution(fields);

  const patch = (partial: Partial<BirthFormFields>) => {
    setFields((f) => ({ ...f, ...partial }));
    if (partial.systemMode !== undefined) onSystemModeChange(partial.systemMode);
  };

  const onCitySelect = (city: City) => {
    const zone = zoneForLocation(city.lat, city.lon);
    patch({
      latitude: String(city.lat),
      longitude: String(city.lon),
      zone,
      placeLabel: cityLabel(city),
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit({ ...fields, systemMode });
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5" noValidate>
      <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] text-[var(--text)]">
        {t('birthDetails')}
      </h2>

      <div>
        <label htmlFor="birth-date" className="mb-1 block text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
          {t('date')}
        </label>
        <input
          id="birth-date"
          type="date"
          required
          value={fields.date}
          onChange={(e) => patch({ date: e.target.value })}
          aria-describedby={errors.date ? 'birth-date-err' : undefined}
          className="w-full rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        />
        <FieldError id="birth-date-err" message={errorMessage(errors.date)} />
      </div>

      <SegmentedControl
        name="time-mode"
        legend={t('timeMode')}
        value={fields.timeMode}
        options={TIME_MODES}
        onChange={(v) => patch({ timeMode: v })}
      />

      {fields.timeMode === 'exact' ? (
        <div>
          <label htmlFor="birth-time" className="mb-1 block text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
            {t('time')}
          </label>
          <input
            id="birth-time"
            type="time"
            value={fields.time}
            onChange={(e) => patch({ time: e.target.value })}
            className="w-full rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          />
          <FieldError id="birth-time-err" message={errorMessage(errors.time)} />
        </div>
      ) : null}

      {fields.timeMode === 'unknown' ? (
        <p className="rounded-sm border border-[var(--secondary)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-muted)]" role="status">
          {t('unknownTimeWarning')}
        </p>
      ) : null}

      {fields.timeMode === 'range' ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="time-from" className="mb-1 block text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
              {t('timeFrom')}
            </label>
            <input id="time-from" type="time" value={fields.timeFrom} onChange={(e) => patch({ timeFrom: e.target.value })} className="w-full rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]" />
            <FieldError id="time-from-err" message={errorMessage(errors.timeFrom)} />
          </div>
          <div>
            <label htmlFor="time-to" className="mb-1 block text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
              {t('timeTo')}
            </label>
            <input id="time-to" type="time" value={fields.timeTo} onChange={(e) => patch({ timeTo: e.target.value })} className="w-full rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]" />
            <FieldError id="time-to-err" message={errorMessage(errors.timeTo)} />
          </div>
        </div>
      ) : null}

      <CityCombobox acceptLanguage="en" onSelect={onCitySelect} value={fields.placeLabel} />

      <details
        open={coordsOpen}
        onToggle={(e) => setCoordsOpen((e.target as HTMLDetailsElement).open)}
        className="rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2"
      >
        <summary className="cursor-pointer text-sm text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]">
          {t('enterCoordinates')}
        </summary>
        <p className="mt-2 text-xs text-[var(--text-muted)]">{t('manualCoordsHint')}</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="lat" className="mb-1 block text-xs text-[var(--text-muted)]">
              {t('latitude')}
            </label>
            <input
              id="lat"
              inputMode="decimal"
              value={fields.latitude}
              onChange={(e) => patch({ latitude: e.target.value, zone: '', placeLabel: '' })}
              className="w-full rounded-sm border border-[var(--rule)] bg-[var(--bg)] px-2 py-1.5 tabular-nums text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            />
            <FieldError id="lat-err" message={errors.latitude ? t('invalidCoordinates') : undefined} />
          </div>
          <div>
            <label htmlFor="lon" className="mb-1 block text-xs text-[var(--text-muted)]">
              {t('longitude')}
            </label>
            <input
              id="lon"
              inputMode="decimal"
              value={fields.longitude}
              onChange={(e) => patch({ longitude: e.target.value, zone: '', placeLabel: '' })}
              className="w-full rounded-sm border border-[var(--rule)] bg-[var(--bg)] px-2 py-1.5 tabular-nums text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            />
          </div>
        </div>
      </details>

      {place ? (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-[var(--rule)] pt-3 text-sm">
          <dt className="text-[var(--text-muted)]">{t('coordinates')}</dt>
          <dd className="tabular-nums text-right">
            {fields.latitude}, {fields.longitude}
          </dd>
          <dt className="text-[var(--text-muted)]">{t('timezone')}</dt>
          <dd className="text-right">{place.zone}</dd>
          <dt className="text-[var(--text-muted)]">{t('utcOffset')}</dt>
          <dd className="tabular-nums text-right">{place.offsetLabel}</dd>
        </dl>
      ) : null}
      {place?.resolution === 'dst-gap-shifted' ? (
        <p className="text-xs text-[var(--danger)]" role="status">
          {t('dstGap')}
        </p>
      ) : null}
      {place?.resolution === 'dst-ambiguous-earlier' ? (
        <p className="text-xs text-[var(--text-muted)]" role="status">
          {t('dstOverlap')}
        </p>
      ) : null}

      <div>
        <label htmlFor="forecast-months" className="mb-1 block text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
          {t('forecastMonths')}
        </label>
        <select
          id="forecast-months"
          value={fields.forecastMonths}
          onChange={(e) => patch({ forecastMonths: Number(e.target.value) })}
          className="w-full rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          {Array.from({ length: MAX_FORECAST_MONTHS }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <SegmentedControl
        name="system"
        legend={t('systemsShown')}
        value={systemMode}
        options={SYSTEM_MODES}
        onChange={(v) => {
          onSystemModeChange(v);
          patch({ systemMode: v });
        }}
      />

      <SegmentedControl name="node" legend={t('rahuKetu')} value={fields.nodeType} options={NODE_OPTIONS} onChange={(v) => patch({ nodeType: v })} />

      {submitError ? (
        <p className="text-sm text-[var(--danger)]" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={computing} aria-busy={computing}>
          {t('calculate')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            const example = randomExampleFields();
            setFields(example);
            onSystemModeChange(example.systemMode);
          }}
        >
          {t('loadExample')}
        </Button>
      </div>
    </form>
  );
}