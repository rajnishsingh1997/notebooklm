import { Switch } from '@base-ui/react/switch'
import { MoonIcon, SunIcon } from 'lucide-react'
import { useThemeStore } from '@/stores/theme-store'

export function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const isDark = theme === 'dark'
  const Icon = isDark ? MoonIcon : SunIcon

  return (
    <Switch.Root
      aria-label="Dark theme"
      checked={isDark}
      onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
      className="inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-input p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Switch.Thumb className="flex size-6 items-center justify-center rounded-full bg-background text-foreground shadow-sm transition-transform data-checked:translate-x-5">
        <Icon className="size-3.5" aria-hidden="true" />
      </Switch.Thumb>
    </Switch.Root>
  )
}
