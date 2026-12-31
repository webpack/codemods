const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  module: {
    rules: [
      { test: /\.html$/, use: "raw-loader" },
      { test: /\.(txt|html)$/, exclude: /node_modules/, use: "raw-loader" },
      { test: /\.html$/, exclude: [/public/, /src/], use: "raw-loader" },
      { test: /\.html$/, include: "/src/emails", loader: "file-loader" },
      { test: /\.html$/, use: ["raw-loader", "markdown-loader"] },
      { test: /\.txt$/, use: "raw-loader" },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({ template: "src/index.html" }),
    new HtmlWebpackPlugin({ filename: "b.html", template: path.resolve(__dirname, "public", "b.html") }),
  ],
};
