const { ManifestPlugin } = require("webpack");

module.exports = [
  {
    entry: "./a.js",
    plugins: [
      new ManifestPlugin({
        prefix: "",
        // Review: images and other assets are now named by their path in the sources
        serialize: ({ assets }) => {
          const files = Object.entries(assets).map(([name, { file }]) => ({ name: "app/" + name, path: file }));
          const manifest = Object.assign({ version: "1" }, Object.fromEntries(files.filter((file) => !file.name.endsWith(".map")).map((file) => ({ ...file, name: file.name.toLowerCase() })).sort((a, b) => a.name.localeCompare(b.name)).map((file) => [file.name, file.path])));
          return ((manifest) => JSON.stringify(manifest))(manifest);
        },
      }),
    ],
  },
  { output: { publicPath: "https://cdn.example.com" }, plugins: [isProd && new ManifestPlugin({
    prefix: "https://cdn.example.com/",
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  })] },
];
