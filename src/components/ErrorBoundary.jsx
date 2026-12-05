import { Component } from 'react'

// Shows a friendly error instead of a blank page if a component crashes.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="page">
          <div className="lesson-block" style={{ textAlign: 'center' }}>
            <h2>Something went wrong �</h2>
            <p style={{ color: 'var(--muted)' }}>
              {String(this.state.error?.message ?? this.state.error)}
            </p>
            <button className="btn primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
