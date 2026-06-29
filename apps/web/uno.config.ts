import {
  defineConfig,
  presetIcons,
  presetTypography,
  presetWind4,
} from 'unocss'

export default defineConfig({
  content: {
    filesystem: [
      'src/**/*.{js,ts,jsx,tsx,mdx}',
      '../../packages/*/src/**/*.{js,ts,jsx,tsx}',
    ],
  },
  presets: [
    presetWind4(),
    presetIcons({
      collections: {
        lucide: () =>
          import('@iconify-json/lucide').then((module) => module.icons),
      },
    }),
    presetTypography(),
  ],
  safelist: [
    'i-lucide-panel-left-open',
    'i-lucide-panel-left-close',
    'i-lucide-panel-right-open',
    'i-lucide-panel-right-close',
  ],
  shortcuts: {
    'panel-surface': 'rounded-xl border border-border bg-surface shadow-sm',
    'focus-ring': 'outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-primary',
  },
  theme: {
    colors: {
      background: 'var(--background)',
      foreground: 'var(--foreground)',
      surface: 'var(--surface)',
      muted: 'var(--muted)',
      'muted-foreground': 'var(--muted-foreground)',
      border: 'var(--border)',
      primary: 'var(--primary)',
      'primary-foreground': 'var(--primary-foreground)',
      destructive: 'var(--destructive)',
      card: 'var(--surface)',
      'card-foreground': 'var(--foreground)',
      ring: 'var(--primary)',
      'ring-offset': 'var(--background)',
      accent: 'var(--muted)',
      'accent-foreground': 'var(--foreground)',
      input: 'var(--background)',
      popover: 'var(--surface)',
      'popover-foreground': 'var(--foreground)',
      secondary: 'var(--muted)',
      'secondary-foreground': 'var(--foreground)',
    },
  },
})
