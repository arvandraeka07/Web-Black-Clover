/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Hover hanya aktif di perangkat dengan penunjuk sungguhan, agar state hover
  // tidak menempel setelah tap di layar sentuh.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        night: '#081210',
        abyss: '#0e1b19',
        plum: '#132b27',
        grape: '#1a3a33',
        amethyst: '#2f8f74',
        magenta: '#22a06b',
        rose: '#7ff0bd',
        silver: '#eef6f2',
        steel: '#9db8ae',
        gold: '#f2c96b',
        violet: '#d9a62e',
        sky: '#6fb7e0',
        parchment: '#14201e',
        parchdark: '#d9a62e',
        ink: '#231800',
        blood: '#e05959',
      },
      fontFamily: {
        display: ['"Pixelify Sans"', 'ui-monospace', 'Consolas', 'monospace'],
        body: ['Nunito', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '14px',
        '3xl': '16px',
      },
      boxShadow: {
        glow: '0 3px 0 0 #04100d',
        goldglow: '0 3px 0 0 #04100d',
        pixel: '0 3px 0 0 #04100d',
      },
      keyframes: {
        floatUp: {
          '0%': { opacity: '0', transform: 'translateY(0) scale(0.8)' },
          '20%': { opacity: '1', transform: 'translateY(-12px) scale(1.15)' },
          '100%': { opacity: '0', transform: 'translateY(-56px) scale(1)' },
        },
        smoke: {
          '0%': { opacity: '0.15', transform: 'translateY(0) translateX(0) scale(1)' },
          '50%': { opacity: '0.35', transform: 'translateY(-18px) translateX(10px) scale(1.12)' },
          '100%': { opacity: '0.1', transform: 'translateY(-36px) translateX(-8px) scale(1.05)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.72' },
        },
        pageOpen: {
          '0%': { transform: 'perspective(900px) rotateY(-85deg)', opacity: '0.2' },
          '70%': { transform: 'perspective(900px) rotateY(6deg)', opacity: '1' },
          '100%': { transform: 'perspective(900px) rotateY(0deg)', opacity: '1' },
        },
        riseIn: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.6' },
          '100%': { transform: 'scale(1.35)', opacity: '0' },
        },
        bob: {
          '50%': { transform: 'translateY(-4px)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(0.6)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        floatUp: 'floatUp 1.35s ease-out forwards',
        smoke: 'smoke 9s ease-in-out infinite',
        flicker: 'flicker 2.8s ease-in-out infinite',
        pageOpen: 'pageOpen 0.9s ease-out both',
        riseIn: 'riseIn 0.35s ease-out both',
        pulseRing: 'pulseRing 1.6s ease-out infinite',
        bob: 'bob 1.2s steps(2, end) infinite',
        pop: 'pop 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
