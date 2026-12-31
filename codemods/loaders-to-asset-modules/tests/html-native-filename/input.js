module.exports = {
  output: { htmlFilename: "index.html" },
  module: {
    rules: [{ test: /\.html$/, use: "raw-loader" }, { test: /\.txt$/, use: "raw-loader" }],
  },
};
