import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error): void {
    console.error('HookSync ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0F0E13] text-[#F5F3F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#16151E] border border-white/[0.08] rounded-[10px] p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-[4px] bg-[#FF2E93] text-white grid place-items-center font-mono font-bold text-sm">
                H
              </div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
                HookSync
              </h1>
            </div>
            <p className="text-sm text-[#F5F3F7]/70 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] hover:bg-[#E01F7D] transition-colors"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
