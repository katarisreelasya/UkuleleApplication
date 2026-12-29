import { Component } from 'react'

/** Shows a way back if a page breaks, where React would otherwise leave an empty screen */
export class Rescue extends Component<{ children: React.ReactNode }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main role="alert" className="stage mx-auto mt-16 max-w-lg space-y-4 p-8 text-center">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="text-stage-muted">Your songs, coins and progress are safe. Load the page again to carry on.</p>
        <div className="flex justify-center gap-3">
          <button className="button button-primary h-11" onClick={() => location.reload()}>Load again</button>
          <button className="button h-11" onClick={() => { location.hash = 'home'; location.reload() }}>Go to Home</button>
        </div>
      </main>
    )
  }
}
