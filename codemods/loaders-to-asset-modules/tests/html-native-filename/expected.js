module.exports = {
  output: { htmlFilename: "index.html" },
  module: {
    rules: [{ test: /\.html$/, type: "asset/source" }, { test: /\.txt$/, type: "asset/source" }],
  },
};
