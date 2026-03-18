import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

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
