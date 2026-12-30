/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Warm stone & alabaster neutral palette (calm, editorial, human-preferred)
        navy: {
          50: '#f6f5f1',
          100: '#eceae4',
          200: '#ddd9cf',
          300: '#c7c1b4',
          400: '#9c9486',
          500: '#78716c',
          600: '#57534e',
          700: '#3f3a34',
          800: '#2b2722',
          900: '#1f1c19',
          950: '#161412',
        },
        // Remap legacy electric -> deep civic forest green (trustworthy, natural, zero AI neon)
        electric: {
          50: '#eff6f3',
          100: '#d7ebe2',
          200: '#b0d6c6',
          300: '#7cb9a2',
          400: '#4a967a',
          500: '#267358',
          600: '#1b5e4a',
          700: '#174c3c',
          800: '#143d31',
          900: '#103127',
        },
        // Remap cold blue-grey slate -> warm stone so every page shares one cohesive human palette
        slate: {
          50: '#f6f5f1',
          100: '#efede8',
          200: '#e4e0d8',
          300: '#d2cdc2',
          400: '#a39c90',
          500: '#736c63',
          600: '#57524a',
          700: '#3f3b35',
          800: '#292521',
          900: '#1c1917',
          950: '#141210',
        },
        // Remap zinc -> warm stone as well for total visual harmony across all 24 pages
        zinc: {
          50: '#f6f5f1',
          100: '#efede8',
          200: '#e4e0d8',
          300: '#d2cdc2',
          400: '#a39c90',
          500: '#736c63',
          600: '#57524a',
          700: '#3f3b35',
          800: '#292521',
          900: '#1c1917',
          950: '#141210',
        },
        forest: {
          50: '#eff6f3',
          100: '#d7ebe2',
          600: '#1b5e4a',
          700: '#174c3c',
          800: '#143d31',
        },
        terracotta: {
          50: '#fdf3ee',
          100: '#f9dfd2',
          600: '#c2410c',
          700: '#9a3412',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgba(28, 25, 23, 0.04)',
        glow: '0 1px 3px 0 rgba(28, 25, 23, 0.06)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.22s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
