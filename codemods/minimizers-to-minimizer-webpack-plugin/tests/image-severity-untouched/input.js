const ImageMinimizerPlugin = require("image-minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: [new ImageMinimizerPlugin({ severityError: "warning", minimizer: { implementation: ImageMinimizerPlugin.svgoMinify } })] } };
