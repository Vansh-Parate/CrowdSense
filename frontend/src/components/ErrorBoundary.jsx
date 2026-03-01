import React from 'react'

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // In a prototype we just log to console.
    // Could integrate with monitoring later.
    console.error('ErrorBoundary caught error', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-bg-card border border-border rounded-[12px] p-5">
          <div className="text-sm font-semibold text-danger mb-1">
            Something went wrong in this panel.
          </div>
          <div className="text-xs text-text-muted">
            The rest of the dashboard is still running.
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

