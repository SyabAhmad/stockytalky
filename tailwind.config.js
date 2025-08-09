/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Primary brand colors
        primary: {
          50: '#f3f1ff',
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
        // Dark theme colors
        dark: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
        // Accent colors
        accent: {
          purple: '#8b5cf6',
          pink: '#ec4899',
          blue: '#3b82f6',
          cyan: '#06b6d4',
          green: '#10b981',
          yellow: '#f59e0b',
          red: '#ef4444',
        },
        // Trading specific colors
        trading: {
          profit: '#10b981',
          loss: '#ef4444',
          warning: '#f59e0b',
          info: '#3b82f6',
        }
      },
      backgroundColor: {
        'app-bg': '#0a0a0a',
        'card-bg': '#1a1a1a',
        'hover-bg': '#2a2a2a',
      },
      textColor: {
        'app-text': '#ffffff',
        'muted-text': '#a1a1aa',
        'accent-text': '#8b5cf6',
      },
      borderColor: {
        'app-border': '#2a2a2a',
        'accent-border': '#8b5cf6',
      },
      gradients: {
        'hero': 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 50%, #2a2a2a 100%)',
        'card': 'linear-gradient(145deg, #1a1a1a 0%, #2a2a2a 100%)',
        'purple': 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
      }
    },
  },
  plugins: [],
}

