const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  module: {
    rules: [
      { test: /\.html$/, exclude: [/[\\/]src[\\/]index\.html$/, /[\\/]public[\\/]b\.html$/], type: "asset/source" },
      { test: /\.(txt|html)$/, exclude: [/node_modules/, /[\\/]src[\\/]index\.html$/, /[\\/]public[\\/]b\.html$/], type: "asset/source" },
      { test: /\.html$/, exclude: [/public/, /src/], type: "asset/source" },
      { test: /\.html$/, include: "/src/emails", loader: "file-loader" },
      { test: /\.html$/, use: ["raw-loader", "markdown-loader"] },
      { test: /\.txt$/, type: "asset/source" },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({ template: "src/index.html" }),
    new HtmlWebpackPlugin({ filename: "b.html", template: path.resolve(__dirname, "public", "b.html") }),
  ],
};
