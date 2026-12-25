import { Component, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface AppErrorBoundaryState {
  failed: boolean;
}

/** Catches rejected resources and render errors without taking down the dev panel. */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
