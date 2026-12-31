const { WebpackManifestPlugin } = require("webpack-manifest-plugin");

module.exports = {
  output: { publicPath: paths.publicUrl },
  plugins: [
    new WebpackManifestPlugin(),
    new WebpackManifestPlugin({ fileName: "a.json", publicPath: "/a" }),
    new WebpackManifestPlugin({ fileName: "b.json", publicPath: paths.publicUrl }),
  ],
};
