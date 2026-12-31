const { WebpackManifestPlugin } = require("webpack-manifest-plugin");
const { merge } = require("webpack-merge");
const common = require("./common");

module.exports = merge(common, {
  entry: "./src/index.js",
  plugins: [new WebpackManifestPlugin()],
});
