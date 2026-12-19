import { Component, Suspense } from 'react';

/** Keeps a broken or missing feature from taking the whole page down. */
export default class Safe extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.warn('[feature failed]', err); }
  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return <Suspense fallback={this.props.loading ?? null}>{this.props.children}</Suspense>;
  }
}
