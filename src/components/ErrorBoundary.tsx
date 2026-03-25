import { Component, type ReactNode } from "react";
import { PageContainer } from "@/components/layout/page-container";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Error boundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <h1 className="text-2xl font-semibold">Something went wrong.</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            An unexpected error occurred. Try refreshing the page.
          </p>
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => this.setState({ hasError: false })}
              className="rounded-md border border-border px-4 py-2 text-sm transition hover:bg-secondary"
            >
              Try Again
            </button>
            <a
              href="/"
              className="rounded-md bg-acm-gradient px-4 py-2 text-sm text-white"
            >
              Go Home
            </a>
          </div>
        </PageContainer>
      );
    }

    return this.props.children;
  }
}
