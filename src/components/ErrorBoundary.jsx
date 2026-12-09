import { Component } from 'react'
import ErrorMessage from './ErrorMessage.jsx'

/**
 * Safety net: if a component throws while rendering (for example because an
 * error from the service layer was not handled), the user sees a message with a
 * reload button instead of a blank page.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled error in the interface:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorMessage
          error={this.state.error.message || 'Alguna cosa ha fallat.'}
          onRetry={() => window.location.reload()}
        />
      )
    }
    return this.props.children
  }
}