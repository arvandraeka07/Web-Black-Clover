/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#070d0b',
        abyss: '#0b1411',
        plum: '#0e1a16',
        grape: '#15271f',
        amethyst: '#27392f',
        magenta: '#43d69b',
        rose: '#8af2cb',
        silver: '#e8f1ec',
        steel: '#8ea39a',
        gold: '#f2c94c',
        violet: '#9b6ef3',
        sky: '#38c6e8',
        parchment: '#f1e3c2',
        parchdark: '#d9c293',
        ink: '#07100c',
        blood: '#ef476f',
      },
      fontFamily: {
        display: ['"Pixelify Sans"', 'ui-monospace', 'Consolas', 'monospace'],
        body: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '2px',
        md: '2px',
        lg: '3px',
        xl: '3px',
        '2xl': '4px',
        '3xl': '4px',
      },
      boxShadow: {
        glow: '2px 2px 0 0 rgba(0, 0, 0, 0.6)',
        goldglow: '2px 2px 0 0 rgba(0, 0, 0, 0.6)',
        pixel: '2px 2px 0 0 rgba(0, 0, 0, 0.65)',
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
