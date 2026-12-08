import React from "react";
import ReactDOM from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import App from "./App";
import { initializeStorage } from "./lib/persistence";
import "./index.css";

const isNativePlatform = Capacitor.isNativePlatform();

document.documentElement.dataset.platform = isNativePlatform ? Capacitor.getPlatform() : "web";

if (!isNativePlatform && "serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "localhost")) {
  let isReloadingForServiceWorker = false;

  const activateWaitingWorker = (worker: ServiceWorker | null | undefined) => {
    worker?.postMessage({ type: "SKIP_WAITING" });
  };

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js", { updateViaCache: "none" })
      .then((registration) => {
        const refreshRegistration = () => registration.update().catch(() => undefined);

        refreshRegistration();
        activateWaitingWorker(registration.waiting);

        registration.addEventListener("updatefound", () => {
          const nextWorker = registration.installing;
          if (!nextWorker) return;

          nextWorker.addEventListener("statechange", () => {
            if (nextWorker.state === "installed" && navigator.serviceWorker.controller) {
              activateWaitingWorker(nextWorker);
            }
          });
        });

        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            refreshRegistration();
          }
        });
      })
      .catch(() => undefined);
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (isReloadingForServiceWorker) return;
    isReloadingForServiceWorker = true;
    window.location.reload();
  });
}

const root = ReactDOM.createRoot(document.getElementById("root")!);

async function startApp() {
  try {
    await initializeStorage();
    root.render(<React.StrictMode><App /></React.StrictMode>);
  } catch {
    const ru = document.documentElement.lang === "ru";
    root.render(
      <main className="app-frame justify-center gap-4 p-8">
        <h1 className="section-title">EatLog</h1>
        <p>{ru ? "Не удалось открыть сохранённые данные. Попробуйте снова." : "Could not open saved data. Please try again."}</p>
        <button className="button-primary" onClick={() => void startApp()}>{ru ? "Повторить" : "Try again"}</button>
      </main>
    );
  }
}

void startApp();
