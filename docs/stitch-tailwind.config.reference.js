/**
 * Reference copy of the original Google Stitch Tailwind v3 config extracted from
 * the exported `code.html` files (`<script id="tailwind-config">`).
 *
 * In `frontend/`, these exact design tokens are ported to Tailwind CSS v4
 * `@theme inline` variables inside `frontend/src/app/globals.css`.
 *
 * @type {import('tailwindcss').Config}
 */
const stitchTailwindConfig = {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "warm-ivory": "#FAF9F6",
        "deep-charcoal": "#171717",
        "electric-blue": "#315CF5",
        "champagne-gold": "#E6C27C",
        "on-champagne-gold": "#261900",
        "surface-dark": "#141518",
        "on-surface-dark": "#FAF9F6",
        "light-primary": "#315CF5",
        "light-on-primary": "#FFFFFF",
        "light-primary-container": "#F0EFFF",
        "light-on-primary-container": "#001355",
        "light-secondary": "#171717",
        "light-on-secondary": "#FFFFFF",
        "light-surface": "#FAF9F6",
        "light-surface-container-lowest": "#FFFFFF",
        "light-surface-container-low": "#F1F1EE",
        "light-surface-container": "#E3E2E0",
        "light-on-surface": "#171717",
        "light-on-surface-variant": "#5E5F5D",
        "light-outline": "#777775",
        "light-outline-variant": "#E3E2E0",
        "light-success": "#15803D",
        "light-on-success": "#FFFFFF",
        "light-success-container": "#DCFCE7",
        "light-on-success-container": "#14532D",
        "light-error": "#BA1A1A",
        "light-on-error": "#FFFFFF",
        "light-error-container": "#FFEDEA",
        "light-on-error-container": "#410002",
        "dark-primary": "#93A6FF",
        "dark-on-primary": "#001355",
        "dark-surface": "#141518",
        "dark-on-surface": "#FAF9F6",
        "dark-on-surface-variant": "#ABABA9",
        "dark-outline-variant": "#2F312F",
      },
      borderRadius: {
        none: "0px",
        xs: "4px",
        sm: "6px",
        DEFAULT: "8px",
        md: "10px",
        lg: "12px",
        full: "9999px",
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        section: "48px",
        "page-margin": "48px",
      },
      fontFamily: {
        display: ['"Inter"', "sans-serif"],
        headline: ['"Inter"', "sans-serif"],
        title: ['"Inter"', "sans-serif"],
        body: ['"Inter"', "sans-serif"],
        label: ['"Inter"', "sans-serif"],
      },
      fontSize: {
        "display-lg": ["56px", { lineHeight: "62px", letterSpacing: "-1.4px", fontWeight: "700" }],
        "display-lg-mobile": ["32px", { lineHeight: "38px", letterSpacing: "-0.6px", fontWeight: "700" }],
        "headline-lg": ["28px", { lineHeight: "34px", letterSpacing: "-0.4px", fontWeight: "600" }],
        "headline-md": ["24px", { lineHeight: "30px", letterSpacing: "-0.3px", fontWeight: "600" }],
        "title-lg": ["18px", { lineHeight: "24px", letterSpacing: "-0.2px", fontWeight: "600" }],
        "title-md": ["15px", { lineHeight: "22px", letterSpacing: "-0.1px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "24px", letterSpacing: "0px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "21px", letterSpacing: "0px", fontWeight: "400" }],
        "body-sm": ["12px", { lineHeight: "18px", letterSpacing: "0px", fontWeight: "400" }],
        "label-lg": ["14px", { lineHeight: "20px", letterSpacing: "0px", fontWeight: "600" }],
        "label-md": ["12px", { lineHeight: "16px", letterSpacing: "0.2px", fontWeight: "500" }],
        "label-sm": ["12px", { lineHeight: "14px", letterSpacing: "0.4px", fontWeight: "600" }],
      },
      transitionDuration: {
        "state-change": "150ms",
        "surface-enter": "250ms",
        "surface-exit": "150ms",
      },
      transitionTimingFunction: {
        "state-change": "ease-out",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
        "surface-exit": "cubic-bezier(0.3, 0, 1, 1)",
      },
    },
  },
};

module.exports = stitchTailwindConfig;
