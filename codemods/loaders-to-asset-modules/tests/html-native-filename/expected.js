module.exports = {
  output: { htmlFilename: "index.html" },
  module: {
    rules: [{ test: /\.html$/, use: "raw-loader" }, { test: /\.txt$/, type: "asset/source" }],
  },
};
