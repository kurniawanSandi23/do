/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#020617',
          card: '#0b1329',
          border: '#1e293b',
          neonBlue: '#00f0ff',
          neonGreen: '#39ff14',
          neonRed: '#ff007f',
        }
      },
      boxShadow: {
        neon: '0 0 15px rgba(0, 240, 255, 0.3)',
      }
    },
  },
  plugins: [],
}