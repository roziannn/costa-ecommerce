"use client";

import { useEffect } from "react";

export default function ThemeInitializer() {
  useEffect(() => {
    try {
      const isDark = window.localStorage.getItem("costa-theme") === "dark";
      document.documentElement.classList.toggle("dark", isDark);
    } catch {
      // Ignore unavailable localStorage.
    }
  }, []);

  return null;
}
