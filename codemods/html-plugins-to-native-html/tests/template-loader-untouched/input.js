const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [{ test: /\.hbs$/, loader: "handlebars-loader" }],
  },
  plugins: [new HtmlWebpackPlugin({ template: "./src/index.hbs" })],
};
