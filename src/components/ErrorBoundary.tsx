import { Component, type ReactNode } from 'react';

export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
          <div className="max-w-lg w-full rounded-3xl border border-red-500/30 bg-red-950/20 p-6 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl gradient-red flex items-center justify-center font-black text-2xl mb-4">Y</div>
            <h1 className="text-2xl font-black mb-2">YASS-SHOP loaded with an error</h1>
            <p className="text-white/60 text-sm mb-4">Refresh the page. If this appears on Render, check that the Start Command is node server.cjs.</p>
            <pre className="text-left text-xs whitespace-pre-wrap break-words bg-black/40 rounded-xl p-3 text-red-200">
              {this.state.error.message}
            </pre>
            <button onClick={() => location.reload()} className="btn-primary mt-4 w-full">Refresh</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}