import { WebpackManifestPlugin } from "webpack-manifest-plugin";

export default {
  entry: "./src/index.js",
  plugins: [new WebpackManifestPlugin({ fileName: "asset-manifest.json", writeToFileEmit: false })],
};
