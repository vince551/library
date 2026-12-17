import { Component } from "react";

export class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("AMG Library failed to render:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main role="alert" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "32px 18px", background: "#f3f8f5", color: "#17372b", fontFamily: "Manrope, system-ui, sans-serif" }}>
          <section style={{ width: "min(620px, 100%)", padding: "32px", border: "1px solid #d7e6dc", borderRadius: "20px", background: "#fff", boxShadow: "0 18px 55px rgba(20,60,42,.09)" }}>
            <p style={{ margin: 0, color: "#087f5b", fontWeight: 800, letterSpacing: ".12em", fontSize: "12px" }}>AMG LIBRARY</p>
            <h1 style={{ margin: "12px 0", fontSize: "clamp(24px, 5vw, 34px)" }}>We hit a loading problem.</h1>
            <p style={{ lineHeight: 1.65 }}>The library could not finish displaying this page. The technical error has been recorded in the browser console.</p>
            <pre style={{ padding: "14px", borderRadius: "10px", background: "#f4f7f5", color: "#7b2525", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: "12px" }}>{String(this.state.error?.message || this.state.error)}</pre>
            <button type="button" onClick={() => window.location.reload()} style={{ marginTop: "10px", border: 0, borderRadius: "10px", padding: "12px 18px", background: "#087f5b", color: "white", fontWeight: 700, cursor: "pointer" }}>Reload AMG Library</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
