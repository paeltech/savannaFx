const path = require("path");
const jiti = require(require.resolve("jiti", { paths: [require.resolve("tailwindcss")] }))(__filename);
const { Colors, Palette } = jiti(path.resolve(__dirname, "../shared/constants/colors.ts"));

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const toKebab = (tokens) =>
  Object.fromEntries(Object.entries(tokens).map(([name, value]) => [kebab(name), value]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Generated from shared/constants/colors.ts
      colors: {
        ...toKebab(Palette),
        ...toKebab(Colors),
      },
    },
  },
  plugins: [],
};
