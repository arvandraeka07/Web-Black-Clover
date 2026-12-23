/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#08060d',
        abyss: '#0d0916',
        plum: '#1a1029',
        grape: '#2b1846',
        amethyst: '#4a2b74',
        magenta: '#ff2e88',
        rose: '#ff6fb0',
        silver: '#cfd6e4',
        steel: '#8b93a8',
        gold: '#e8c36a',
        parchment: '#f1e3c2',
        parchdark: '#d9c293',
        ink: '#2a1a10',
        blood: '#b3123f',
      },
      fontFamily: {
        display: ['UnifrakturCook', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(255, 46, 136, 0.35)',
        goldglow: '0 0 24px rgba(232, 195, 106, 0.35)',
      },
      keyframes: {
        floatUp: {
          '0%': { opacity: '0', transform: 'translateY(0) scale(0.8)' },
          '20%': { opacity: '1', transform: 'translateY(-12px) scale(1.15)' },
          '100%': { opacity: '0', transform: 'translateY(-56px) scale(1)' },
        },
        smoke: {
          '0%': { opacity: '0.15', transform: 'translateY(0) translateX(0) scale(1)' },
          '50%': { opacity: '0.45', transform: 'translateY(-18px) translateX(10px) scale(1.15)' },
          '100%': { opacity: '0.1', transform: 'translateY(-36px) translateX(-8px) scale(1.05)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.72' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pageOpen: {
          '0%': { transform: 'perspective(900px) rotateY(-95deg)', opacity: '0.2' },
          '70%': { transform: 'perspective(900px) rotateY(6deg)', opacity: '1' },
          '100%': { transform: 'perspective(900px) rotateY(0deg)', opacity: '1' },
        },
        riseIn: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        floatUp: 'floatUp 1.35s ease-out forwards',
        smoke: 'smoke 9s ease-in-out infinite',
        flicker: 'flicker 2.8s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
        pageOpen: 'pageOpen 1.1s ease-out both',
        riseIn: 'riseIn 0.35s ease-out both',
        pulseRing: 'pulseRing 1.6s ease-out infinite',
      },
    },
  },
  plugins: [],
};
