/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
      },
      colors: {
        navy: {
          950: '#0b1426',
          900: '#0f1c36',
          800: '#162544',
          700: '#1e325c'
        },
        gold: {
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04'
        }
      }
    }
  },
  plugins: []
};

