import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Gaming theme dark colors
        'gg-dark': '#0a0e27',
        'gg-darker': '#060918',
        'gg-accent': '#6366f1',
        'gg-accent-hover': '#4f46e5',
        'gg-secondary': '#8b5cf6',
        'gg-success': '#10b981',
        'gg-error': '#ef4444',
        'gg-warning': '#f59e0b',
      },
    },
  },
  plugins: [],
}
export default config
