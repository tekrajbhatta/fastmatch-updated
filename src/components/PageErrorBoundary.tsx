'use client';

import { Component, type ReactNode } from 'react';
import { unstable_rethrow } from 'next/navigation';
import ErrorPage from '@/components/site/ErrorPage';

interface Props { address: string; children: ReactNode }
interface State { broke: boolean; address: string }

/**
 * Shows the error page in place of a page that broke, on the server or in the
 * browser. The header and footer stay (SiteChrome puts this inside <main>).
 *
 * Why not Next's own error.tsx: in Next 15.5 its code is one more file the
 * page waits for while it starts, and when that came late, React drew the
 * whole page a second time (error 418, about one load in six on a busy
 * computer). This is part of SiteChrome's code, so nothing extra is waited for.
 */
export default class PageErrorBoundary extends Component<Props, State> {
  state: State = { broke: false, address: this.props.address };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    unstable_rethrow(error); // "Page not found" and redirects are Next's to handle.
    // For Google's crawler Next keeps the text the server sent, as before, so an
    // event's page is never read as "Something went wrong".
    if (/Googlebot/i.test(navigator.userAgent)) throw error;
    return { broke: true };
  }

  /** On another page: start afresh. */
  static getDerivedStateFromProps({ address }: Props, state: State): Partial<State> | null {
    return address === state.address ? null : { broke: false, address };
  }

  render() {
    return this.state.broke ? <ErrorPage /> : this.props.children;
  }
}
