/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        coal: '#6b7280',
        gas: '#f59e0b',
        nuclear: '#8b5cf6',
        hydro: '#3b82f6',
        solar: '#f97316',
        wind: '#22c55e',
        biomass: '#84cc16',
        other: '#94a3b8',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
