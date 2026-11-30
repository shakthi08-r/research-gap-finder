/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          primary: '#155E59',
          secondary: '#287C75',
          light: '#EAF3F1',
        },
        crimson: {
          muted: '#A84444',
          light: '#F8EEEE',
        },
        canvas: '#F7F8F8',
        surface: '#FFFFFF',
        ink: {
          primary: '#202A2A',
          secondary: '#667575',
          muted: '#929C9B',
        },
        border: {
          subtle: '#DFE5E4',
        },
      },
      fontFamily: {
        sans: ['Inter', '"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        lg: '8px',
      },
    },
  },
  plugins: [],
};
