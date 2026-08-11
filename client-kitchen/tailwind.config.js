/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        status: {
          pending: '#F0C040',
          cooking: '#4A90D9',
          done: '#52C41A',
        }
      },
      fontFamily: {
        sans: ['PingFang SC', 'Microsoft YaHei', 'monospace'],
      }
    },
  },
  plugins: [],
};
