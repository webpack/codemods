const { ManifestPlugin } = require("webpack");
const { merge } = require("webpack-merge");
const common = require("./common");

module.exports = merge(common, {
  entry: "./src/index.js",
  plugins: [new ManifestPlugin({
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  })],
});
