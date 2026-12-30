const ImageMinimizerPlugin = require("image-minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: [new ImageMinimizerPlugin({
  minimizer: { implementation: ImageMinimizerPlugin.svgoMinify },
  generator: [{ preset: "webp", implementation: ImageMinimizerPlugin.sharpGenerate, options: { encodeOptions: { webp: {} } } }],
})] } };
