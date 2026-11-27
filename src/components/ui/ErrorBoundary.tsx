import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '../../i18n/strings';

/** Props for {@link ErrorBoundary}. */
export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Changing this value clears a caught error (e.g. a new chart was calculated). */
  resetKey?: unknown;
}

interface ErrorBoundaryState {
  error: Error | null;
  resetKey: unknown;
}

/** Catches render errors in a section and shows a friendly message with a reload button instead of a blank page. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return props.resetKey !== state.resetKey ? { error: null, resetKey: props.resetKey } : null;
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Keep the detail for developers; the UI shows a plain message.
    console.error('Section failed to render', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="rounded-sm border border-[var(--rule)] bg-[var(--surface)] p-4">
        <p className="font-semibold">{t('sectionErrorTitle')}</p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{t('sectionErrorBody')}</p>
        <button type="button" className="mt-3 rounded-sm border border-[var(--rule)] px-3 py-1.5 text-sm" onClick={() => window.location.reload()}>
          {t('sectionErrorReload')}
        </button>
      </div>
    );
  }
}
