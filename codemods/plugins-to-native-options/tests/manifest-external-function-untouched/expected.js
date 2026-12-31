const { WebpackManifestPlugin } = require("webpack-manifest-plugin");

module.exports = { entry: "./a.js", plugins: [new WebpackManifestPlugin({ filter: (file) => isWanted(file) })] };
