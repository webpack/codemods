module.exports = {
  entry: { main: "./src/index.html" },
  module: {
    rules: [{ test: /\.html$/, exclude: /[\\/]src[\\/]index\.html$/, type: "asset/source" }, { test: /\.txt$/, type: "asset/source" }],
  },
};
