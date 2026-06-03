/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#0057FF",
        secondary: "#00C2FF",
        success: "#00C853",
        warning: "#FFB300",
        emergency: "#FF3D00",
        surface: {
          light: "#F8FAFC",
          dark: "#0F172A",
        },
        card: {
          light: "#FFFFFF",
          dark: "#1E293B",
        },
        muted: {
          light: "#64748B",
          dark: "#94A3B8",
        },
      },
      borderRadius: {
        xl: "20px",
        "2xl": "24px",
      },
      fontFamily: {
        inter: ["Inter_400Regular", "Inter_500Medium", "Inter_600SemiBold", "Inter_700Bold"],
        display: ["Inter_700Bold"],
      },
    },
  },
  plugins: [],
};
