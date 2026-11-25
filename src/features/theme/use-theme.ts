import { useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

const THEME_KEY = "zakaria.theme";

function getInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // storage unavailable — default to light
  }
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
  } catch {
    // non-fatal
  }
    const root = document.documentElement;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101e20" : "#164c48");
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
  }, [theme]);

  const toggleTheme = () =>
    setTheme((prev) => (prev === "light" ? "dark" : "light"));

  return { theme, toggleTheme };
}
