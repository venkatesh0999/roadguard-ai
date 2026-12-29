/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d8e2f0',
          200: '#b3c6e2',
          300: '#82a2cf',
          400: '#537bb8',
          500: '#355c99',
          600: '#26467a',
          700: '#1c355e',
          800: '#132440',
          900: '#0b1628',
          950: '#060d1a',
        },
        electric: {
          50: '#eef6ff',
          100: '#d9ebff',
          200: '#bcddff',
          300: '#8ec8ff',
          400: '#59a8ff',
          500: '#2b82ff',
          600: '#1562f5',
          700: '#0f4ce1',
          800: '#133eb6',
          900: '#16388f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 15px -3px rgba(11, 22, 40, 0.08), 0 4px 6px -4px rgba(11, 22, 40, 0.04)',
        glow: '0 0 0 1px rgba(43, 130, 255, 0.25), 0 12px 32px -8px rgba(43, 130, 255, 0.28)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-soft': 'pulseSoft 2.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};
