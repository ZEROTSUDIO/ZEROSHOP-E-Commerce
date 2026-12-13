"use client";

export interface MidtransSnapCallbacks {
  onSuccess?: (result: Record<string, unknown>) => void;
  onPending?: (result: Record<string, unknown>) => void;
  onError?: (result: Record<string, unknown>) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (snapToken: string, callbacks?: MidtransSnapCallbacks) => void;
    };
  }
}

let snapScriptPromise: Promise<void> | null = null;

/**
 * Dynamically loads Midtrans Snap.js (Sandbox or Production) once per session.
 */
export function loadMidtransSnapScript(
  scriptUrl: string,
  clientKey: string
): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Snap.js can only load in the browser."));
  }

  if (window.snap) {
    return Promise.resolve();
  }

  if (snapScriptPromise) {
    return snapScriptPromise;
  }

  snapScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-midtrans-snap="true"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Failed to load Midtrans Snap script."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.setAttribute("data-client-key", clientKey);
    script.setAttribute("data-midtrans-snap", "true");

    script.onload = () => resolve();
    script.onerror = () => {
      snapScriptPromise = null;
      reject(new Error("Failed to load Midtrans Snap script."));
    };

    document.body.appendChild(script);
  });

  return snapScriptPromise;
}
