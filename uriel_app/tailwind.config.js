/** Uriel Tailwind config (same design system as the Next.js version).
 *
 * Follows engagengrow.com: Fraunces headings + Inter body, deep "ink" dark sections, ivory light
 * sections, fine 1px lines, soft shadows. Colours: the logo's sage, warm ivory, gold accents, and
 * the logo green for text.
 *
 * Build:  npm run build:css   (writes static/css/site.css; the server only serves that file)
 */
module.exports = {
  content: ["./templates/**/*.html", "./static/js/**/*.js"],
  theme: {
    extend: {
      // Brand colours come from the client's logo card: sage background #9bbab5, logo green #304836.
      colors: {
        // The client's sage: header, page tops and hero.
        sage: { DEFAULT: "#9bbab5", 50: "#f4f8f7", 100: "#e6efed", 200: "#cfdfdb", 300: "#b6ceca", 400: "#9bbab5", 500: "#86a8a2", 600: "#6f928c" },
        // Logo green: text and the dark buttons.
        ink: {
          950: "#18271d", 900: "#223428", 800: "#304836", 700: "#3e5a46", 600: "#557260", 100: "#e3ece8",
          DEFAULT: "#24382b", soft: "#334a3c", muted: "#4d6356",
        },
        // Gold accent (same family as stockbata.in). 400 = buttons and badges (with logo-green text),
        // 500/600 = lines and borders, 700 = small text on ivory (readable), 800 = large italic words
        // on ivory, 900 = large italic words on sage, 100 = tinted icon tiles.
        gold: { 900: "#5c4419", 800: "#6e5220", 700: "#8a6a2c", 600: "#a8813c", 500: "#c9a35c", 400: "#dcbd83", 300: "#e9d4a5", 100: "#f6eedd" },
        // Warm ivory for the content sections, as on stockbata.in.
        ivory: { 50: "#fffdf8", 100: "#faf7f0", 200: "#f2ecdf" },
        line: { DEFAULT: "#e6e0d3", strong: "#d6cfbe" },
        // Older class names still used by the owner dashboard
        forest: { 950: "#18271d", 900: "#223428", 800: "#304836", 700: "#3e5a46", 100: "#e3ece8" },
      },
      fontFamily: {
        serif: ["Fraunces", "Georgia", '"Times New Roman"', "serif"],
        sans: ["Inter", '"Segoe UI"', "system-ui", "-apple-system", "Roboto", "Arial", "sans-serif"],
      },
      maxWidth: { wrap: "1120px" },
      boxShadow: {
        card: "0 1px 2px rgba(11,38,34,.05), 0 8px 24px rgba(11,38,34,.06)",
        lift: "0 12px 32px rgba(11,38,34,.12)",
        shot: "0 24px 60px rgba(11,38,34,.12)",
        deep: "0 30px 80px rgba(0,0,0,.35)",
        glow: "0 -10px 70px rgba(155,186,181,.18), 0 30px 80px rgba(0,0,0,.40)",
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
