module.exports = {
  experiments: { html: true },
  module: {
    rules: [{ test: /\.html$/, type: "asset/source" }, { test: /\.txt$/, type: "asset/source" }],
  },
};
