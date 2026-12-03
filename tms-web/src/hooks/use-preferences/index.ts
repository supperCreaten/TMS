import type { PreferencesState, RootState } from "@/interface"
import { initialState as DEFAULT_PREFERENCES } from "@/store/modules/preferences"
import { resolveIsDark } from "@/utils/theme"

import { useEffect, useMemo, useState } from "react"
import { shallowEqual, useSelector } from "react-redux"

function getSystemPrefersDark() {
  if (typeof window === "undefined" || !window.matchMedia) return false
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

/** 订阅单个偏好字段，避免无关字段变更带动重渲 */
export function usePreference<K extends keyof PreferencesState>(key: K): PreferencesState[K] {
  return useSelector((state: RootState) => state.preferences[key])
}

/**
 * 主题衍生标记：只订 themeMode / sidebarTheme + 系统配色。
 */
export function usePreferenceTheme() {
  const themeMode = usePreference("themeMode")
  const sidebarTheme = usePreference("sidebarTheme")
  const [systemPrefersDark, setSystemPrefersDark] = useState(getSystemPrefersDark)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches)
    setSystemPrefersDark(mq.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  const isDark = resolveIsDark(themeMode, systemPrefersDark)
  const isMenuDark = sidebarTheme === "dark" || isDark
  const menuTheme: "light" | "dark" = isMenuDark ? "dark" : "light"

  return {
    themeMode,
    sidebarTheme,
    isDark,
    isMenuDark,
    menuTheme,
    isLight: !isDark,
  }
}

/**
 * 全量偏好（设置面板「是否默认」等场景）。
 * 布局壳层请改用 usePreference / usePreferenceTheme，避免整树订阅。
 */
export function usePreferences() {
  const preferences = useSelector((state: RootState) => state.preferences, shallowEqual)
  const theme = usePreferenceTheme()
  const isDefault = useMemo(() => {
    return Object.entries(DEFAULT_PREFERENCES).every(([key, value]) => {
      return preferences[key as keyof typeof preferences] === value
    })
  }, [preferences])

  return {
    ...preferences,
    ...theme,
    isDefault,
  }
}
