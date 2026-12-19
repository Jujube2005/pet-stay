"use client";

import { useEffect, useState } from "react";

const SUCCESS_KEY = "petstay-owner-hotel-created";

export function CreationSuccessNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SUCCESS_KEY) === "1") {
        window.sessionStorage.removeItem(SUCCESS_KEY);
        setVisible(true);
        const timeout = window.setTimeout(() => setVisible(false), 6000);
        return () => window.clearTimeout(timeout);
      }
    } catch {
      // Storage may be unavailable in a restricted browser context.
    }
  }, []);

  if (!visible) return null;

  return <p role="status" className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">Your hotel was created successfully.</p>;
}
