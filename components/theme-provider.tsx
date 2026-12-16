"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

const THEME_STORAGE_KEY = "dershane_theme_v1";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");
  const [theme, setThemeState] = useState<Theme>("light");

  const applyTheme = (next: Theme, allowDark: boolean) => {
    const root = document.documentElement;
    if (allowDark && next === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const next: Theme = saved === "dark" ? "dark" : "light";
      setThemeState(next);
      applyTheme(next, isAdminRoute);
    } catch {
      applyTheme("light", false);
    }
  }, [isAdminRoute]);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    applyTheme(next, isAdminRoute);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggleButton({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Açık Moda Geç" : "Koyu Moda Geç"}
      aria-label={isDark ? "Açık Moda Geç" : "Koyu Moda Geç"}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#203B5C] shadow-2xs transition hover:border-[#B18A52] dark:border-[#24344D] dark:bg-[#162235] dark:text-[#E2E8F0] ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-[#E8C483]" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[#203B5C]" />
      )}
      {!compact && <span>{isDark ? "Açık Mod" : "Koyu Mod"}</span>}
    </button>
  );
}
