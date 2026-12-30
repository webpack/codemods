const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  module: {
    rules: [
      { test: /\.html$/, use: "raw-loader" },
      { test: /\.(txt|html)$/, use: "raw-loader" },
      { include: "/src/files", use: "file-loader" },
      { test: /\.txt$/, type: "asset/source" },
    ],
  },
  plugins: [new HtmlWebpackPlugin({ template: "src/index.html" })],
};
