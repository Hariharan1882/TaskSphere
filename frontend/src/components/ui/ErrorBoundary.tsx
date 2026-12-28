import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
          <div className="card max-w-md p-6 text-center">
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Unexpected error</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{this.state.message || 'Something went wrong while rendering this view.'}</p>
            <button className="btn-primary mt-4" onClick={() => window.location.reload()}>
              Reload TaskSphere
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
