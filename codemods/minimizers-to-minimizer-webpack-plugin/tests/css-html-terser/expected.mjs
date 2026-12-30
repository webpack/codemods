import MinimizerPlugin from "minimizer-webpack-plugin";

export default {
  optimization: {
    minimizer: [new MinimizerPlugin(), new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }), new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser })],
  },
};
