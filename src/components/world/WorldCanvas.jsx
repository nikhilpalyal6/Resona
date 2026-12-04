import { Component, Suspense, lazy } from 'react'

const LazyInnerCanvas = lazy(() => import('./WorldCanvasInner.jsx'))

class WorldErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

/**
 * Lazy-loaded continuous 3D Canvas wrapper with WebGL & reduced-motion fallback.
 */
export function WorldCanvas(props) {
  const fallback = (
    <div
      className="fixed inset-0 z-0 studio-stage-light studio-grid-bg pointer-events-none"
      aria-hidden="true"
    />
  )

  return (
    <WorldErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LazyInnerCanvas {...props} />
      </Suspense>
    </WorldErrorBoundary>
  )
}
