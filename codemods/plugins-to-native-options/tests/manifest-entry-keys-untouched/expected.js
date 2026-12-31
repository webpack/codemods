const { WebpackManifestPlugin } = require("webpack-manifest-plugin");

module.exports = { entry: "./a.js", plugins: [new WebpackManifestPlugin({ useEntryKeys: true })] };
