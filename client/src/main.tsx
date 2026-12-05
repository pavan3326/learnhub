import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Apply the saved theme before the first render. It used to be applied only when the header's theme button mounted,
// so pages without that header (content-studio detail pages, the course player) opened in light for dark-mode users.
// Same rule as the toggle: saved choice first, then the OS preference.
try {
  const stored = localStorage.getItem("theme");
  const dark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
} catch {}

// Global error reporter — catches unhandled errors and promise rejections
function reportError(message: string, stack?: string) {
  fetch("/api/client-errors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, stack, url: window.location.href, userAgent: navigator.userAgent }),
  }).catch(() => {});
}

window.addEventListener("error", (e) => {
  reportError(e.message, e.error?.stack);
});

window.addEventListener("unhandledrejection", (e) => {
  const msg = e.reason instanceof Error ? e.reason.message : String(e.reason);
  const stack = e.reason instanceof Error ? e.reason.stack : undefined;
  reportError(msg, stack);
});

createRoot(document.getElementById("root")!).render(<App />);

// Register service worker for PWA
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
