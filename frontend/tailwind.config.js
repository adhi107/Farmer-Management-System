/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rythu: {
          50: '#f0f4e9',
          100: '#e3eddc',
          200: '#ccdfc2',
          300: '#b0cda3',
          400: '#89b57c',
          500: '#4c7d45',
          600: '#32643d',
          700: '#295333',
          800: '#23452c',
          900: '#1b3926',
          950: '#142c1e',
        },
        slate: {
          50: '#f7f6ee',
          100: '#efefe5',
          200: '#dedfd2',
          300: '#cbd0c0',
          400: '#a1ad9e',
          500: '#627063',
          600: '#526052',
          700: '#435247',
          800: '#324438',
          850: '#283a2d',
          900: '#203428',
          950: '#14281c',
        }
      },
      fontFamily: {
        telugu: ['"Noto Sans Telugu"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Telugu"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace']
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.06)',
        'card-hover': '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
      }
    },
  },
  plugins: [],
}
