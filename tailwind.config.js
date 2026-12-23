/** Uriel Tailwind config.
 *
 * The design system follows engagengrow.com (exhibition_app/templates/landing_v2.html):
 * Fraunces headings + Inter body, deep "ink" dark sections, ivory light sections,
 * fine 1px lines, soft shadows, and one accent colour. Here the accent is peacock green
 * (engagengrow uses gold) and the ink is a deep green-black instead of navy.
 */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Deep green-black: dark sections, nav, footer, body text
        ink: {
          950: "#061a17", 900: "#0b2622", 800: "#13362f", 700: "#1d4a41", 600: "#36685d", 100: "#e4eeeb",
          DEFAULT: "#0b2622", soft: "#3d524d", muted: "#5f716c",
        },
        // Accent (replaces engagengrow's gold). 600 is dark enough for small text on ivory;
        // 400 is the accent to use on dark backgrounds.
        peacock: { 700: "#04655e", 600: "#087a70", 500: "#0e9384", 400: "#4dbdae", 300: "#7fd0c4", 100: "#ddf1ed" },
        ivory: { 50: "#fffdf8", 100: "#faf7f0", 200: "#f2ecdf" },
        line: { DEFAULT: "#e4dfd2", strong: "#d6cfbe" },
        // Older class names still used by the owner dashboard
        forest: { 950: "#061a17", 900: "#0b2622", 800: "#13362f", 700: "#1d4a41", 100: "#e4eeeb" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", '"Times New Roman"', "serif"],
        sans: ["var(--font-sans)", '"Segoe UI"', "system-ui", "-apple-system", "Roboto", "Arial", "sans-serif"],
      },
      maxWidth: { wrap: "1120px" },
      boxShadow: {
        card: "0 1px 2px rgba(11,38,34,.05), 0 8px 24px rgba(11,38,34,.06)",
        lift: "0 12px 32px rgba(11,38,34,.12)",
        shot: "0 24px 60px rgba(11,38,34,.12)",
        deep: "0 30px 80px rgba(0,0,0,.35)",
        glow: "0 -10px 70px rgba(77,189,174,.16), 0 30px 80px rgba(0,0,0,.45)",
      },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(18px)" }, to: { opacity: "1", transform: "none" } },
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        "fade-up": "fadeUp .7s ease both",
        "fade-in": "fadeIn .35s ease-out both",
      },
    },
  },
  plugins: [],
};
