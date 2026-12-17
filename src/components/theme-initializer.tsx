"use client";

import { useEffect } from "react";

export default function ThemeInitializer() {
  useEffect(() => {
    try {
      if (window.localStorage.getItem("costa-theme") === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } catch {
      // Ignore unavailable localStorage (for example, strict privacy settings).
    }
  }, []);

  return null;
}
