import { Component } from 'react'

/** Catches a crash below it so one broken part can never blank the whole page. */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.warn('[INVENTUM] A part of the page failed and was switched off.', error)
    this.props.onError?.(error)
  }

  render() {
    return this.state.failed ? this.props.fallback ?? null : this.props.children
  }
}
