import MinimizerPlugin from "minimizer-webpack-plugin";

export default {
  optimization: {
    minimizer: [
      new MinimizerPlugin({
        test: /\.svg$/i,
        parallel: 2,
        minify: [
          { implementation: MinimizerPlugin.svgoMinify },
          { implementation: MinimizerPlugin.sharpMinify, options: { encodeOptions: { png: { quality: 80 } } } },
        ],
      }),
      new MinimizerPlugin({
        test: /\.(jpe?g|png|gif|tif|webp|svg|avif|jxl)$/i,
        minify: { implementation: MinimizerPlugin.imageminMinify, options: { plugins: ["gifsicle"] } },
      }),
    ],
  },
};
