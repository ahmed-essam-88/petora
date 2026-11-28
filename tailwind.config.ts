import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { brand: { 50:"#fff7ed",100:"#ffedd5",200:"#fed7aa",300:"#fdba74",400:"#fb923c",500:"#f97316",600:"#ea580c",700:"#c2410c" }, ink:"#1f2937", leaf:{50:"#f0fdf4",500:"#22c55e",600:"#16a34a",700:"#15803d"} },
    fontFamily: { sans: ["system-ui","Segoe UI","Tahoma","Arial","sans-serif"] },
    boxShadow: { card: "0 4px 24px -6px rgba(0,0,0,.12)" }
  } },
  plugins: [],
} satisfies Config;
