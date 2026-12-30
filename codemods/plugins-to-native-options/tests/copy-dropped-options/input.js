const CopyPlugin = require("copy-webpack-plugin");

module.exports = {
  output: {
    clean: true,
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: "public",
          noErrorOnMissing: true,
          force: false,
          info: { minimized: true },
        },
        { from: "missing", noErrorOnMissing: true },
      ],
      options: { concurrency: 50 },
    }),
  ],
};
