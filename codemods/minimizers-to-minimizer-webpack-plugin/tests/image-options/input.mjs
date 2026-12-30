import ImageMinimizerPlugin from "image-minimizer-webpack-plugin";

export default {
  optimization: {
    minimizer: [
      new ImageMinimizerPlugin({
        test: /\.svg$/i,
        loader: false,
        concurrency: 2,
        minimizer: [
          { implementation: ImageMinimizerPlugin.svgoMinify },
          { implementation: ImageMinimizerPlugin.sharpMinify, options: { encodeOptions: { png: { quality: 80 } } } },
        ],
        deleteOriginalAssets: false,
      }),
      new ImageMinimizerPlugin({
        loader: false,
        minimizer: { implementation: ImageMinimizerPlugin.imageminMinify, options: { plugins: ["gifsicle"] } },
      }),
    ],
  },
};
