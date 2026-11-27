import { lazy, Suspense, useState } from 'react';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { useChartSession, type ChartSession } from '../hooks/useChartSession';
import { useTheme } from '../hooks/useTheme';
import { t } from '../i18n/strings';
import { type BirthFormFields, type SystemMode, hasErrors, validateBirthForm } from '../lib/birthInput';
import { BirthForm } from './birth-form/BirthForm';
import { ThemeToggle } from './ui/ThemeToggle';

/** The results (sky hero, summary, charts) live in their own chunk so the first load stays small. */
const ResultsView = lazy(() => import('./results/ResultsView'));

/** Title bar: app name, the "Edit birth details" toggle (after a chart exists) and the theme toggle. */
function AppHeader({ showEdit, formOpen, onToggleForm }: { showEdit: boolean; formOpen: boolean; onToggleForm: () => void }) {
  const theme = useTheme();
  return (
    <header className="app-header">
      <h1 className="app-header-title">{t('appTitle')}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {showEdit ? (
          <button type="button" className="chip-btn" aria-expanded={formOpen} aria-controls="birth-form-panel" onClick={onToggleForm}>
            {formOpen ? t('hideDetails') : t('editDetails')}
          </button>
        ) : null}
        <ThemeToggle preference={theme.preference} onChange={theme.setPreference} />
      </div>
    </header>
  );
}

/** The lazy results, or a prompt before the first Calculate. */
function Results({ session, systemMode }: { session: ChartSession; systemMode: SystemMode }) {
  if (!session.chart) return <p className="text-[var(--text-muted)]">{t('noResultsYet')}</p>;
  return (
    <ErrorBoundary resetKey={session.chart}>
      <Suspense fallback={<p className="text-[var(--text-muted)]">{t('loadingSky')}</p>}>
        <ResultsView
          chart={session.chart}
          placeLabel={session.lastFields?.placeLabel ?? ''}
          systemMode={systemMode}
          boundaryNotes={session.boundaryNotes}
          rangeRows={session.rangeRows}
          lagnaChanges={session.lagnaChangeList}
          usedRangeMidpoint={session.usedRangeMidpoint}
        />
      </Suspense>
    </ErrorBoundary>
  );
}

/** Page flow: birth form → Calculate → the Hundred-Year Sky hero, summary cards and charts at the selected moment. */
export function ChartPage() {
  const session = useChartSession();
  const [systemMode, setSystemMode] = useState<SystemMode>('both');
  const [editing, setEditing] = useState(false);
  const chart = session.chart;
  const formOpen = !chart || editing;

  const handleSubmit = (fields: BirthFormFields) => {
    setSystemMode(fields.systemMode);
    // Close the edit panel only for a valid form, so validation errors stay visible.
    if (!hasErrors(validateBirthForm(fields))) setEditing(false);
    session.submit(fields);
  };

  return (
    <div className="min-h-screen text-[var(--text)]">
      <a className="skip-link" href="#timeline-track">
        {t('skipToTimeline')}
      </a>
      <AppHeader showEdit={chart !== null} formOpen={formOpen} onToggleForm={() => setEditing((v) => !v)} />

      <div className={formOpen ? 'form-panel' : 'hidden'} id="birth-form-panel">
        <BirthForm
          errors={session.formErrors}
          submitError={session.submitError}
          computing={session.computing}
          onSubmit={handleSubmit}
          systemMode={systemMode}
          onSystemModeChange={setSystemMode}
        />
      </div>

      <main className="app-main">
        <Results session={session} systemMode={systemMode} />
      </main>

      <footer className="app-footer">{t('disclaimer')}</footer>
    </div>
  );
}
