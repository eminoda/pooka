module.exports = {
  plugins: {
    './postcss-unocss.cjs': {
      content: [
        './src/**/*.{js,ts,jsx,tsx,mdx}',
        '../../packages/**/*.{js,ts,jsx,tsx}',
      ],
    },
  },
}
