
import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import { router } from "./app/router";
import { I18nProvider } from "./i18n/I18nContext";
import {
  trackEvent,
  trackMetaEvent,
  startTrackingHeartbeat,
} from "./lib/tracking";

import "./index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error('Root element "#root" was not found in index.html');
}

let lastTrackedLocation = "";

const recordPageView = (location: typeof router.state.location) => {
  const current = `${location.pathname}${location.search}`;

  if (!current || current === lastTrackedLocation) return;

  lastTrackedLocation = current;

  trackEvent({
    eventName: "PageView",
    pageUrl: `${window.location.origin}${current}`,
  });

  trackMetaEvent("PageView");
};

const stopTrackingHeartbeat = startTrackingHeartbeat();

window.addEventListener("pagehide", stopTrackingHeartbeat, {
  once: true,
});

recordPageView(router.state.location);

router.subscribe((state) => recordPageView(state.location));

createRoot(rootElement).render(
  <StrictMode>
    <I18nProvider>
      <Suspense
        fallback={
          <div
            dir="rtl"
            className="flex min-h-screen items-center justify-center bg-[#F7F8FA]"
          >
            <div className="text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#29245F]/20 border-t-[#29245F]" />
              <p className="mt-4 text-sm text-[#29245F]">
                جاري تحميل الصفحة...
              </p>
            </div>
          </div>
        }
      >
        <RouterProvider router={router} />
      </Suspense>
    </I18nProvider>
  </StrictMode>
);
