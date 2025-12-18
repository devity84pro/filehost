
/** @type {import('tailwindcss').Config} */
const colors = require('tailwindcss/colors')

module.exports = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './contexts/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        // SF Pro (system font) with Inter as fallback
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'var(--font-inter)',
          'system-ui',
          'sans-serif'
        ],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        // --- THEME CONTROLLER ---
        // "E-Z" Style: Royal Blue Primary
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6', // Main Blue (Lighter)
          600: '#2563eb', // Main Blue (Buttons) - Matches E-Z Logo Blue
          700: '#1d4ed8', // Hover Blue
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        
        // Backgrounds - Strict Rootz Black
        neutral: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5', // Grayish White Text
          300: '#d4d4d4',
          400: '#a3a3a3', // 10% Accent Text
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          850: '#1f1f1f',
          900: '#111111', // Card Backgrounds
          950: '#0a0a0a',
        },
        
        // Custom black - rgb(10, 10, 10) instead of pure black
        black: 'rgb(10, 10, 10)',
      }
    },
  },
  plugins: [],
}
