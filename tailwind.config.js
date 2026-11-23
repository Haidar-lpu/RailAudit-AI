/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        railway: {
          50: '#F0F5FA',
          100: '#E1EBF5',
          200: '#C4D7EB',
          300: '#9ABFE0',
          400: '#6AA1D0',
          500: '#4182C0',
          600: '#1D63A8',
          700: '#154E89',
          800: '#134074',
          900: '#0B2545',
          950: '#051329',
        },
        navy: {
          DEFAULT: '#0B2545',
          light: '#134074',
          dark: '#06172B',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          subtle: '#F8FAFC',
          muted: '#F1F5F9',
          border: '#E2E8F0',
        }
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

