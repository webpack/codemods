const ManifestPlugin = require("webpack-manifest-plugin");

module.exports = [
  {
    entry: "./a.js",
    plugins: [
      new ManifestPlugin({
        basePath: "app",
        seed: { version: "1" },
        filter: (file) => !file.name.endsWith(".map"),
        map: (file) => ({ ...file, name: file.name.toLowerCase() }),
        sort: (a, b) => a.name.localeCompare(b.name),
        serialize: (manifest) => JSON.stringify(manifest),
      }),
    ],
  },
  { output: { publicPath: "https://cdn.example.com" }, plugins: [isProd && new ManifestPlugin({ removeKeyHash: /-[a-f0-9]{8}/g })] },
];
