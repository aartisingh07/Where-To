/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: {
          DEFAULT: 'var(--bg-surface)',
          alt: 'var(--bg-surface-alt)',
          hover: 'var(--bg-surface-hover)',
        },
        ink: {
          DEFAULT: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        hairline: {
          DEFAULT: 'var(--border-hairline)',
          soft: 'var(--border-hairline-soft)',
          strong: 'var(--border-strong)',
        },
        terracotta: {
          DEFAULT: 'var(--accent-terracotta)',
          hover: 'var(--accent-terracotta-hover)',
          soft: 'var(--accent-terracotta-soft)',
          border: 'var(--accent-terracotta-border)',
        },
        olive: {
          DEFAULT: 'var(--accent-olive)',
          hover: 'var(--accent-olive-hover)',
          soft: 'var(--accent-olive-soft)',
          border: 'var(--accent-olive-border)',
        },
        onaccent: 'var(--text-on-accent)',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'sans-serif'],
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '12px',
        md: '12px',
        lg: '14px',
        xl: '16px',
        '2xl': '18px',
        '3xl': '20px',
      },
      boxShadow: {
        'warm-sm': 'var(--shadow-card-soft)',
        'warm-md': 'var(--shadow-card-hover)',
        'warm-btn': 'var(--shadow-btn-hover)',
      },
      animation: {
        'slide-up': 'slideUp var(--duration-base) var(--ease-out-gentle)',
        'slide-down': 'slideDown var(--duration-fast) var(--ease-out-gentle)',
        'fade-in': 'fadeIn var(--duration-base) var(--ease-out-gentle)',
        'scale-in': 'scaleIn var(--duration-base) var(--ease-out-gentle)',
        'scale-up': 'scaleIn var(--duration-base) var(--ease-out-gentle)',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-6px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.97)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
