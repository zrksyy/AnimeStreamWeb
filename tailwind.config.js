/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#09090c',
        panel: '#111116',
        'panel-alt': '#101014',
        accent: {
          DEFAULT: '#f28b70',
          soft: '#f5a58c',
          strong: '#ffab8f',
        },
        // Liquid Glass — iridescent chromatic palette
        'glass-electric': '#7c3aed',
        'glass-violet': '#8b5cf6',
        'glass-soft-magenta': '#f472b6',
        'glass-magenta': '#ec4899',
        'glass-cyan': '#22d3ee',
      },
      fontSize: {
        nano: ['9px', { lineHeight: '1.3' }],
        micro: ['10px', { lineHeight: '1.4' }],
      },
      borderRadius: {
        'glass-sm': '0.75rem',
        'glass-md': '1rem',
        'glass-lg': '1.25rem',
        'glass-xl': '1.5rem',
        'glass-2xl': '2rem',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.05), 0 35px 80px rgba(17, 10, 28, 0.75)',
        panel: '0 24px 70px rgba(0,0,0,.22)',
        glass: '0 18px 50px rgba(0,0,0,0.38)',
        'glass-lg': '0 30px 80px rgba(0,0,0,0.5)',
        float: '0 24px 60px rgba(0,0,0,0.45)',
      },
      fontFamily: {
        display: ['Georgia', 'Times New Roman', 'serif'],
        sans: ['Inter', 'Avenir Next', 'Segoe UI', 'sans-serif'],
      },
      backgroundImage: {
        grain: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.06) 0, rgba(255,255,255,0) 40%), linear-gradient(135deg, rgba(122,92,255,0.18), transparent 40%, rgba(255,94,88,0.08) 90%)',
        'accent-glow': 'radial-gradient(120% 120% at 0% 0%, rgba(242,139,112,0.16), transparent 55%)',
      },
    },
  },
  plugins: [],
}
