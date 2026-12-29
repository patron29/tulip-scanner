/** @type {import('tailwindcss').Config} */

// Every colour is a variable in src/index.css, so light and dark are two
// lists of values there and components never mention dark mode.
const color = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: color('page'),
        surface: color('surface'),
        sunken: color('sunken'),
        line: color('line'),
        ink: color('ink'),
        muted: color('muted'),
        leaf: { DEFAULT: color('leaf'), on: color('leaf-on'), soft: color('leaf-soft'), ink: color('leaf-ink') },
        butter: { DEFAULT: color('butter'), ink: color('butter-ink') },
        petal: { DEFAULT: color('petal'), soft: color('petal-soft'), ink: color('petal-ink'), on: color('petal-on') },
        danger: { DEFAULT: color('danger'), soft: color('danger-soft') },
      },
      fontFamily: {
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
    },
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [],
};
