import { useMemo } from 'react';
import { computeNatalChart } from '../astro/chart';
import { SkyPanel } from '../components/sky/SkyPanel';
import { MomentProvider } from '../state/MomentProvider';

/** Dev-only harness (`?preview=sky`): the sky panel for Fixture A, outside the main page. */
export function SkyPreview() {
  const natal = useMemo(
    () => computeNatalChart({ date: { year: 1998, month: 10, day: 5 }, time: { hour: 16, minute: 0 }, latitude: 24.8607, longitude: 67.0011, zone: 'Asia/Karachi' }),
    [],
  );
  return (
    <main className="mx-auto max-w-3xl p-4">
      <MomentProvider birthMs={natal.time.utc.getTime()} zone={natal.input.zone}>
        <SkyPanel natal={natal} />
      </MomentProvider>
    </main>
  );
}
