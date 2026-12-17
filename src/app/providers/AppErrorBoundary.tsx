import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

import { ErrorFallback } from '@/app/providers/ErrorFallback';
import { createLogger } from '@/shared/utils';

const log = createLogger('ErrorBoundary');

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly hasError: boolean;
}

/**
 * Catches an error thrown while rendering, logs it and shows a fallback with a retry.
 * Without it, a render error leaves a blank screen.
 *
 * React supports error boundaries only as class components.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    log.error('render failed', error, { componentStack: info.componentStack });
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback onRetry={this.handleRetry} />;
    }

    return this.props.children;
  }
}
