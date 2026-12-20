import { Component, type ReactNode } from "react";

export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="space-y-3 p-6">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <pre className="whitespace-pre-wrap rounded bg-gray-100 p-3 text-xs">
          {this.state.error.message}
        </pre>
        <button
          onClick={() => location.reload()}
          className="rounded-full bg-green-600 px-5 py-2 text-white"
        >
          Reload
        </button>
      </div>
    );
  }
}
