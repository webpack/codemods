const { WebpackManifestPlugin, getCompilerHooks } = require("webpack-manifest-plugin");

module.exports = {
  entry: "./src/index.js",
  plugins: [new WebpackManifestPlugin({ publicPath: "/" }), new MyPlugin(getCompilerHooks)],
};
