const CopyPlugin = require("copy-webpack-plugin");

module.exports = {
  output: {},
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: "public/robots.txt",
          transform(content, absoluteFrom) {
            return `${content}!`;
          },
        },
        { from: "public/robots.txt", to: "a", async transform(content) { return `${content}?`; } },
        { from: "public/robots.txt", to: "b", transform: (content) => `${content}#` },
        { from: "public/robots.txt", to: "c", transform: { transformer: (content) => `${content}-`, cache: true } },
        { from: "public/robots.txt", to: "d", transform: { transformer: (content) => `${content}+` } },
      ],
    }),
  ],
};
