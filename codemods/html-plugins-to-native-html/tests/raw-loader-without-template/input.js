const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [
      { test: /\.html$/, use: "raw-loader" },
      { test: /\.html$/, include: /emails/, use: ["ejs-compiled-loader"] },
    ],
  },
  plugins: [new HtmlWebpackPlugin({ title: "App" })],
};
