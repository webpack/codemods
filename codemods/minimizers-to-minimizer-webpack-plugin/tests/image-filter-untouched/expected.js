const ImageMinimizerPlugin = require("image-minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: [new ImageMinimizerPlugin({ minimizer: { implementation: ImageMinimizerPlugin.svgoMinify, filter: (source) => source.byteLength > 1024 } })] } };
