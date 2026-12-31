const { WebpackManifestPlugin } = require("webpack-manifest-plugin");

module.exports = {
  output: { publicPath: paths.publicUrl },
  plugins: [new WebpackManifestPlugin({ generate: (seed, files, entrypoints) => ({ ...seed, main: entrypoints.main }) })],
};
