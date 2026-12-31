const webpack = require("webpack");

module.exports = {
  entry: "./src/index.js",
  plugins: [
    new webpack.DefinePlugin({}),
    new webpack.ManifestPlugin({
      filename: "asset-manifest.json",
      prefix: "",
      // Review: images and other assets are now named by their path in the sources
      serialize: ({ assets, entrypoints }) => {
        const files = Object.entries(assets).map(([name, { file }]) => ({ name, path: "/" + file }));
        const entryFiles = Object.fromEntries(
          Object.entries(entrypoints).map(([name, { imports }]) => [name, imports.map((key) => assets[key].file)]),
        );
        const manifest = ((seed, files, entrypoints) => {
          const manifestFiles = files.reduce((manifest, file) => {
            manifest[file.name] = file.path;
            return manifest;
          }, seed);
          const entrypointFiles = entrypoints.main.filter(
            fileName => !fileName.endsWith(".map")
          );

          return { files: manifestFiles, entrypoints: entrypointFiles };
        })({}, files, entryFiles);
        return JSON.stringify(manifest, null, 2);
      },
    }),
  ],
  output: {
    clean: true,
  },
};
