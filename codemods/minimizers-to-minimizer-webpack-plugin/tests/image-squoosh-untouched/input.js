const ImageMinimizerPlugin = require("image-minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: [new ImageMinimizerPlugin({ minimizer: { implementation: ImageMinimizerPlugin.squooshMinify } })] } };
