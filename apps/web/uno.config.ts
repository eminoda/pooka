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
    presetIcons(),
    presetTypography(),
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
    },
  },
})
