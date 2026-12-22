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
        <div className="min-h-screen bg-[#FFF7FA] text-[#1F0F17] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#F3C6DA] rounded-3xl p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#E6006B]">HookSync</h1>
            <p className="text-sm text-[#644052] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-xl bg-[#E6006B] text-white text-sm font-semibold hover:bg-[#B80055] transition-colors"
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
