module.exports = {
  experiments: { html: true },
  module: {
    rules: [{ test: /\.html$/, use: "raw-loader" }, { test: /\.txt$/, use: "raw-loader" }],
  },
};
