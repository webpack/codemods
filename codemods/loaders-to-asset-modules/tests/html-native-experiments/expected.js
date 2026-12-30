module.exports = {
  experiments: { html: true },
  module: {
    rules: [{ test: /\.html$/, use: "raw-loader" }, { test: /\.txt$/, type: "asset/source" }],
  },
};
