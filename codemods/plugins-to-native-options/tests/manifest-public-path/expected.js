const { ManifestPlugin } = require("webpack");

module.exports = {
  output: { publicPath: paths.publicUrl },
  plugins: [
    new ManifestPlugin({
      // Review: images and other assets are now named by their path in the sources
      serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
    }),
    new ManifestPlugin({
      filename: "a.json",
      prefix: "/a/",
      // Review: images and other assets are now named by their path in the sources
      serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
    }),
    new ManifestPlugin({
      filename: "b.json",
      prefix: paths.publicUrl,
      // Review: images and other assets are now named by their path in the sources
      serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
    }),
  ],
};
