"use client";

import { useCallback, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);
  const toggle = useCallback(() => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("patungan-theme", next ? "light" : "dark");
    } catch {
      /* private mode */
    }
  }, [light]);
  return (
    <button type="button" onClick={toggle} aria-label={light ? "Mode gelap" : "Mode terang"} className="btn tap !rounded-full !p-2">
      {light ? <Moon size={15} /> : <Sun size={15} />}
    </button>
  );
}
