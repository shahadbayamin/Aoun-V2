import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        teal: { DEFAULT: "#087F8C", 50: "#E9F4F5", 100: "#CDE8EB", 200: "#9CD3D9", 300: "#5FB8C1", 500: "#087F8C", 600: "#066E79", 700: "#05575F", 800: "#04434A" },
        medblue: { DEFAULT: "#3478C0", 50: "#EBF2FA", 100: "#D4E3F4", 500: "#3478C0", 600: "#2A64A2", 700: "#214F80" },
        navy: { DEFAULT: "#0E2A33", 300: "#8FA3AA", 400: "#5E747C", 500: "#3E5862", 700: "#1B3A44", 900: "#0E2A33" },
        // The "reading room": dark surfaces that hold medical imaging
        film: { DEFAULT: "#0B1E24", 800: "#10272E", 700: "#17333B", line: "#24434C" },
        pulse: "#41D3CF",
        canvas: "#F2F6F6",
        line: "#DCE6E8",
        emergency: { DEFAULT: "#D92D20", 50: "#FEF1F0", 100: "#FDDCD9", 600: "#B42318", 700: "#912018" },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', '"IBM Plex Sans"', "system-ui", "-apple-system", "Segoe UI", "Tahoma", "sans-serif"],
        display: ['"Readex Pro"', '"IBM Plex Sans Arabic"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(14,42,51,.03), 0 10px 30px -18px rgba(14,42,51,.18)",
        lift: "0 30px 60px -30px rgba(11,30,36,.45)",
      },
      keyframes: {
        sweep: { "0%": { transform: "translateY(-10%)", opacity: "0" }, "10%": { opacity: "1" }, "90%": { opacity: "1" }, "100%": { transform: "translateY(110%)", opacity: "0" } },
        beat: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } },
        float: { "0%,100%": { transform: "translateY(0) rotate(-3deg)" }, "50%": { transform: "translateY(-10px) rotate(-3deg)" } },
        rise: { from: { opacity: "0", transform: "translateY(28px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: { float: "float 6s ease-in-out infinite", rise: "rise .9s cubic-bezier(.16,1,.3,1) both", sweep: "sweep 2.6s cubic-bezier(.4,0,.2,1) .4s 1 both", beat: "beat 2s ease-in-out infinite" },
    },
  },
  plugins: [],
};
export default config;
