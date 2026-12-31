const HtmlWebpackPlugin = require("html-webpack-plugin");
const paths = require("./paths");

module.exports = {
  module: { rules: [{ test: /\.html$/, use: "raw-loader" }] },
  plugins: [new HtmlWebpackPlugin({ template: paths.appHtml })],
};
