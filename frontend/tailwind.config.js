/** @type {import('tailwindcss').Config} */
import colors from 'tailwindcss/colors'

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Primary: muted violet used for accents and primary actions
        primary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
        },

        // Small set of brand gradient colors (muted) for subtle accents
        'brand-start': '#6b21a8',
        'brand-mid': '#8b5cf6',
        'brand-end': '#fb923c',

        // Map `blue` to gray to keep existing blue utilities neutral
        blue: colors.gray,
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #6b21a8 0%, #8b5cf6 50%, #fb923c 100%)',
      },
    },
  },
  plugins: [],
}
