const path = require("path");
const { ManifestPlugin } = require("webpack");

module.exports = {
  entry: "./src/index.js",
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "[name].[contenthash].js",
    publicPath: "/assets/",
  },
  plugins: [new ManifestPlugin({
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  })],
};
