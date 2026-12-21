"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

import {
  getThemePreference,
  onThemePreferenceChange,
  setThemePreference,
  type ThemeOrigin,
  type ThemePreference,
} from "@/lib/theme";

const OPTIONS: Record<ThemePreference, { icon: typeof Sun; label: string; next: ThemePreference }> = {
  light: { icon: Sun, label: "claro", next: "dark" },
  dark: { icon: Moon, label: "escuro", next: "light" },
};

/** O tema atual e o que alterná-lo faz: só entre claro e escuro. */
export function useThemeToggle() {
  const preference = useSyncExternalStore(onThemePreferenceChange, getThemePreference, () => "light" as const);
  const { icon, label, next } = OPTIONS[preference];
  return { icon, label, nextLabel: OPTIONS[next].label, toggle: (origin?: ThemeOrigin) => setThemePreference(next, origin) };
}
