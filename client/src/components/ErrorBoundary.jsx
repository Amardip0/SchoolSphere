import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, FileQuestion, ArrowLeft, RefreshCw } from "lucide-react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Something went wrong." };
  }

  componentDidCatch(error) {
    console.error("[SchoolSphere ErrorBoundary]", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="public-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <div className="panel" style={{ maxWidth: 460, width: "100%", padding: 32, textAlign: "center" }}>
            <div className="verify-symbol" style={{ margin: "0 auto 14px", background: "#fff0ef", color: "#b44742" }}>
              <ShieldAlert size={26} />
            </div>
            <div className="eyebrow">UNEXPECTED ERROR</div>
            <h2 style={{ margin: "8px 0 8px" }}>This view hit a snag</h2>
            <p className="muted" style={{ fontSize: 12, marginBottom: 20 }}>
              {this.state.message || "Please reload the page to continue safely."}
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" className="primary-btn" onClick={() => window.location.reload()}>
                <RefreshCw size={14} /> Reload Page
              </button>
              <a href="/" className="outline-btn"><ArrowLeft size={14} /> Go Home</a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function ForbiddenPage() {
  return (
    <div className="public-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="panel" style={{ maxWidth: 460, width: "100%", padding: 32, textAlign: "center" }}>
        <div className="verify-symbol" style={{ margin: "0 auto 14px", background: "#fef3c7", color: "#b45309" }}>
          <ShieldAlert size={26} />
        </div>
        <div className="eyebrow">403 · ACCESS DENIED</div>
        <h2 style={{ margin: "8px 0 8px" }}>You don't have access here</h2>
        <p className="muted" style={{ fontSize: 12, marginBottom: 20 }}>
          This page is restricted to authorized roles. Sign in with the right portal account to continue.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/login" className="primary-btn">Portal Sign In</Link>
          <Link to="/" className="outline-btn"><ArrowLeft size={14} /> Back Home</Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="public-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="panel" style={{ maxWidth: 460, width: "100%", padding: 32, textAlign: "center" }}>
        <div className="verify-symbol" style={{ margin: "0 auto 14px" }}>
          <FileQuestion size={26} />
        </div>
        <div className="eyebrow">404 · PAGE NOT FOUND</div>
        <h2 style={{ margin: "8px 0 8px" }}>We couldn't find that page</h2>
        <p className="muted" style={{ fontSize: 12, marginBottom: 20 }}>
          The link may have moved or no longer exists on SchoolSphere ERP.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/" className="primary-btn"><ArrowLeft size={14} /> Return Home</Link>
          <Link to="/notices" className="outline-btn">Notice Board</Link>
        </div>
      </div>
    </div>
  );
}
