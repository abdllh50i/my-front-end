/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // في v4 ما نحتاج نضيف الألوان هنا، صارت في @theme داخل index.css
  theme: {
    extend: {},
  },
  plugins: [],
}
