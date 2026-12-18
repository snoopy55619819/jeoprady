import { Component, type ReactNode } from "react";
import { Button } from "../ui/Button";

interface ErrorBoundaryProps {
  onReset: () => void;
  children: ReactNode;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  reset = () => {
    this.props.onReset();
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="relative z-10 flex flex-1 items-center justify-center p-6">
        <div className="panel max-w-md rounded-2xl p-6 text-center">
          <h2 className="font-display text-3xl tracking-wide text-accent uppercase">Something broke</h2>
          <p className="mt-2 text-muted">The game hit an error it couldn't recover from.</p>
          <p className="mt-2 font-mono text-xs break-words text-muted">{this.state.error.message}</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button onClick={() => window.location.reload()}>Reload</Button>
            <Button variant="primary" onClick={this.reset}>
              Reset game
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
