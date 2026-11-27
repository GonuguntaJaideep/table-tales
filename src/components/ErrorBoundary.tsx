import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from './Button'
import './ErrorBoundary.css'

type State = { failed: boolean }

/**
 * A safety net. If any screen crashes unexpectedly, people see a friendly
 * message and a way out instead of a blank white page.
 * (React only supports this as a class component.)
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The app crashed', error, info.componentStack)
  }

  // Moving to another screen (e.g. the browser's Back button) gives the app a fresh try.
  private retry = () => this.setState({ failed: false })

  componentDidMount() {
    window.addEventListener('hashchange', this.retry)
  }

  componentWillUnmount() {
    window.removeEventListener('hashchange', this.retry)
  }

  private startOver = () => {
    window.location.hash = '#/'
    window.location.reload()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="crash" role="alert">
        <span className="crash__emoji" aria-hidden>🍳</span>
        <h1>Oops, we dropped the plate</h1>
        <p>Something went wrong on our side. Your craving is safe to rebuild in a moment.</p>
        <Button onClick={this.startOver}>Start over</Button>
      </main>
    )
  }
}
