import { useState } from 'react';
import { useChartSession } from '../hooks/useChartSession';
import { useTheme } from '../hooks/useTheme';
import { t } from '../i18n/strings';
import type { BirthFormFields, SystemMode } from '../lib/birthInput';
import { BirthForm } from './birth-form/BirthForm';
import { ChartsSection } from './charts/ChartsSection';
import { SummaryPanel } from './summary/SummaryPanel';
import { ThemeToggle } from './ui/ThemeToggle';

export function ChartPage() {
  const session = useChartSession();
  const theme = useTheme();
  const [systemMode, setSystemMode] = useState<SystemMode>('both');

  const handleSubmit = (fields: BirthFormFields) => {
    setSystemMode(fields.systemMode);
    session.submit(fields);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--rule)] px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-xl)] sm:text-[length:var(--text-2xl)]">
            {t('appTitle')}
          </h1>
          <ThemeToggle preference={theme.preference} onChange={theme.setPreference} />
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10 lg:px-6">
        <aside className="lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
          <BirthForm
            errors={session.formErrors}
            submitError={session.submitError}
            computing={session.computing}
            onSubmit={handleSubmit}
            systemMode={systemMode}
            onSystemModeChange={setSystemMode}
          />
        </aside>

        <main className="min-w-0 space-y-6 pb-8">
          {session.chart ? (
            <>
              <SummaryPanel
                chart={session.chart}
                systemMode={systemMode}
                boundaryNotes={session.boundaryNotes}
                rangeRows={session.rangeRows}
                lagnaChanges={session.lagnaChangeList}
                usedRangeMidpoint={session.usedRangeMidpoint}
              />
              <ChartsSection chart={session.chart} systemMode={systemMode} />
            </>
          ) : (
            <p className="text-[var(--text-muted)]">{t('noResultsYet')}</p>
          )}
        </main>
      </div>

      <footer className="border-t border-[var(--rule)] px-4 py-4 text-center text-xs text-[var(--text-muted)] sm:px-6">
        {t('disclaimer')}
      </footer>
    </div>
  );
}