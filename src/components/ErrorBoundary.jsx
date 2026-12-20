import React from 'react';
import { logger } from '../utils/logger';
import TulipMark from './TulipMark';

// A dynamic import fails like this when the deployed assets changed under a
// running session (new deploy) or the connection dropped mid-load.
const isChunkLoadError = (error) =>
  /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|chunkloaderror/i
    .test(`${error?.name} ${error?.message}`);

const RELOADED_FLAG = 'tulip_chunk_reload';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    logger.error('Error caught by boundary:', error, errorInfo);

    // Stale-deploy recovery: reload once to pick up the new asset manifest.
    // The sessionStorage flag prevents a reload loop if the chunk is truly gone.
    if (isChunkLoadError(error)) {
      let alreadyReloaded = false;
      try {
        alreadyReloaded = sessionStorage.getItem(RELOADED_FLAG) === '1';
        if (!alreadyReloaded) sessionStorage.setItem(RELOADED_FLAG, '1');
      } catch {
        // sessionStorage unavailable; fall through to the error screen
        alreadyReloaded = true;
      }
      if (!alreadyReloaded) {
        window.location.reload();
        return;
      }
    }

    this.setState({
      error: error,
      errorInfo: errorInfo
    });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      const chunkError = isChunkLoadError(this.state.error);
      return (
        <div className="flex min-h-dvh items-center justify-center p-6">
          <div className="w-full max-w-sm" role="alert">
            <TulipMark className="h-20 w-16" />
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight">
              {chunkError ? 'Connection problem' : 'Something went wrong'}
            </h1>
            <p className="mt-2 text-muted">
              {chunkError
                ? "We couldn't load part of the app. Please check your connection and try again."
                : 'Tulip hit a problem it did not expect. Your saved products are still here.'}
            </p>

            {import.meta.env.DEV && this.state.error && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm text-muted">Error details (development only)</summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-xl bg-sunken p-2 text-xs">
                  {this.state.error.toString()}
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}

            <div className="mt-6 space-y-3">
              <button type="button" onClick={this.handleReset} className="btn-primary w-full">Try Again</button>
              <button type="button" onClick={this.handleGoHome} className="btn-quiet w-full">Go to home</button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
