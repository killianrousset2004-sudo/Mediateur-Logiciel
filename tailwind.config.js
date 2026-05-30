/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#f0eeff',
          100: '#e1ddff',
          200: '#c3bbff',
          300: '#a499ff',
          400: '#6b5dff',
          500: '#3309ff',
          600: '#2a07e0',
          700: '#2005be',
          800: '#17049c',
          900: '#0e0375',
          950: '#07024e',
        },
        dark: {
          50:  '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        ref: ['"Arial Nova"', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
