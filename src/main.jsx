import { createRoot } from "react-dom/client";
import "../amg-design-system.css";
import "../amg-glassmorphism.css";
import "./styles/catalogue.css";
import "./styles/premium-responsive.css";
import "./styles/librarian-workspace.css";
import "./styles/theme-system.css";
import "./styles/auth-experience.css";
import "./styles/catalogue-card-responsive.css";
import "./styles/dark-theme-overrides.css";
import "./styles/notifications.css";
import "./styles/admin-workspace-polish.css";
import "./styles/learner-experience.css";
import "./styles/learner-sidebar.css";
import "./styles/learner-librarian-theme.css";
import "./styles/ebook-reader.css";
import "./styles/whole-site-responsive.css";
import "./styles/catalogue-premium.css";
import App from "./App.jsx";
import { AppErrorBoundary } from "./components/AppErrorBoundary.jsx";

createRoot(document.getElementById("root")).render(
  <AppErrorBoundary><App /></AppErrorBoundary>
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
      console.error("AMG Library service worker registration failed:", error);
    });
  });
}
