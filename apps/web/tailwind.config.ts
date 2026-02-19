import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // JLP brand colors — South Sudan inspired
        primary: {
          50:  '#eef7ed',
          100: '#d5ecd2',
          200: '#a8d9a2',
          300: '#74c06d',
          400: '#4aa843',
          500: '#2d8a2e', // main green
          600: '#246e25',
          700: '#1c541d',
          800: '#153b15',
          900: '#0d220d',
        },
        accent: {
          50:  '#fef3e2',
          100: '#fce0b5',
          200: '#f9c76e',
          300: '#f5a623', // golden accent
          400: '#e0900a',
          500: '#b87408',
          600: '#8f5a06',
          700: '#664105',
          800: '#3d2703',
          900: '#1f1401',
        },
      },
    },
  },
  plugins: [],
};

export default config;
