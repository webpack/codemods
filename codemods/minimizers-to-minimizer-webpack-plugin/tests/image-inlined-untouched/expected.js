const ImageMinimizerPlugin = require("image-minimizer-webpack-plugin");

// The new package wouldn't minify the images that webpack inlines.
module.exports = {
  optimization: {
    minimizer: [
      new ImageMinimizerPlugin({ minimizer: { implementation: ImageMinimizerPlugin.sharpMinify } }),
    ],
  },
};
