const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  module: { rules: [{ test: /\.html$/, type: "asset/source" }] },
  plugins: [new HtmlWebpackPlugin({ title: "App" })],
};
