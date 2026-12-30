const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [
      { test: /\.html$/, use: "raw-loader" },
      {
        test: /\.(txt|html)$/,
        exclude: /node_modules/,
        loader: "raw-loader",
        type: "javascript/auto",
      },
      {
        test: [/\.htm$/, /\.html$/],
        use: [{ loader: "raw-loader", options: { esModule: false } }],
      },
      { test: /\.txt$/, use: "raw-loader" },
    ],
  },
  plugins: [new HtmlWebpackPlugin({ template: "./src/index.html" })],
};
