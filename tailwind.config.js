/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        toxic: {
          50: '#f0fdf4',
          100: '#dcfce7',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          neon: '#39ff14',
          purple: '#8b5cf6',
          dark: '#0a0a0f',
          card: '#13131f',
          accent: '#ec4899',
          danger: '#ef4444'
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
        display: ['"Rubik Bubbles"', '"Impact"', 'cursive', 'sans-serif']
      },
      animation: {
        'shake': 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both',
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-subtle': 'bounceSubtle 2s infinite',
        'glitch': 'glitch 0.3s ease-in-out infinite'
      },
      keyframes: {
        shake: {
          '10%, 90%': { transform: 'translate3d(-2px, 0, 0) rotate(-1deg)' },
          '20%, 80%': { transform: 'translate3d(3px, 0, 0) rotate(2deg)' },
          '30%, 50%, 70%': { transform: 'translate3d(-5px, 0, 0) rotate(-2deg)' },
          '40%, 60%': { transform: 'translate3d(5px, 0, 0) rotate(2deg)' }
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' }
        }
      }
    },
  },
  plugins: [],
}
