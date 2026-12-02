/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        adview: {
          bg: '#050711',
          surface: '#0b1022',
          card: '#101730',
          border: '#1e294b',
          purple: '#7c3aed',
          indigo: '#4f46e5'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
