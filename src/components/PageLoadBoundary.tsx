import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  onReturnHome: () => void;
}
interface State {
  hasError: boolean;
}

/**
 * Secondary pages are loaded dynamically to keep the initial website smaller.
 * A failed chunk (offline, expired deployment or flaky network) must NOT
 * unmount the authenticated app shell or discard the session-only workspaces.
 */
export class PageLoadBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="zakaria-page-error" role="alert" aria-labelledby="zakaria-page-error-heading">
          <h2 id="zakaria-page-error-heading">This page could not load</h2>
          <p>Your connection may be offline or the website may have been updated. Your current account and other pages are still available.</p>
          <p>Please check your connection before trying the page again. Avoid resending private questions automatically.</p>
          <button type="button" onClick={this.props.onReturnHome}>Return to Home</button>
        </section>
      );
    }
    return this.props.children;
  }
}
