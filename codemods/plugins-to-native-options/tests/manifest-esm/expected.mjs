import webpack from "webpack";

export default {
  entry: "./src/index.js",
  plugins: [new webpack.ManifestPlugin({
    filename: "asset-manifest.json",
    prefix: "",
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  })],
};
