import { create } from 'zustand'

type Theme = 'light' | 'dark'

// Keep in sync with the inline script in index.html, which applies the saved
// theme before first paint.
const STORAGE_KEY = 'theme'

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  setTheme: (theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Storage can be blocked; the theme still applies for this visit.
    }
    set({ theme })
  },
}))
