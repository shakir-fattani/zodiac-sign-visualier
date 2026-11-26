import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

/** Dev-only sky harness at `?preview=sky`; never part of the production bundle. */
const SkyPreview = import.meta.env.DEV ? lazy(() => import('./dev/SkyPreview').then((m) => ({ default: m.SkyPreview }))) : null;
const isSkyPreview = SkyPreview !== null && new URLSearchParams(window.location.search).get('preview') === 'sky';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found');

createRoot(rootElement).render(
  <StrictMode>
    {isSkyPreview && SkyPreview ? (
      <Suspense fallback={null}>
        <SkyPreview />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
