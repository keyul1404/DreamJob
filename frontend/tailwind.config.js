/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        midnight: {
          950: "#0B0F2B",
          900: "#10163C",
          800: "#161D4D",
          700: "#212a63",
        },
        gold: {
          400: "#F4C95D",
          500: "#EFB93E",
          600: "#D9A22B",
        },
        mist: {
          100: "#F5F6FA",
          200: "#E7E9F5",
          400: "#9BA0C6",
        },
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
      },
      backgroundImage: {
        "star-field": "radial-gradient(circle at 20% 20%, rgba(244,201,93,0.08), transparent 40%), radial-gradient(circle at 80% 60%, rgba(244,201,93,0.06), transparent 45%)",
      },
    },
  },
  plugins: [],
};
