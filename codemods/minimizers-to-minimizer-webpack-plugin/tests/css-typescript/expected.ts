import MinimizerPlugin from "minimizer-webpack-plugin";
import type { Configuration } from "webpack";

const config: Configuration = {
  optimization: { minimizer: [new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify, parallel: false })] },
};

export default config;
