const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  module: { rules: [{ test: /\.html$/, use: "raw-loader" }] },
  plugins: [new HtmlWebpackPlugin({ title: "App" })],
};
