/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // 'class' lets the in-app toggle force light/dark; it still follows the phone setting by default
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#0a6ee8', soft: '#2f8bff', light: '#8fd0ff', glow: '#3d9bff' },
        beige: '#d1d7c1',
        ink: '#121111', // dark background / light-mode text
        surface: '#1e1e1e', // dark cards
        paper: '#f6f7f9', // light background
        hero: '#41c3d6', // welcome hero background (matches the teal photo)
      },
      fontFamily: {
        gothic: ['Outfit_400Regular'],
        'gothic-bold': ['Outfit_700Bold'],
        mulish: ['Mulish_500Medium'],
        'mulish-bold': ['Mulish_700Bold'],
      },
    },
  },
  plugins: [],
};
