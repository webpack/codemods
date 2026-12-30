import MinimizerPlugin from 'minimizer-webpack-plugin';
import { customMinify } from './custom.mjs';

export default {
  optimization: {
    minimizer: [
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.lightningCssMinify, minimizerOptions: { targets: {} } }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.esbuildMinifyCss }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.swcMinifyCss }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssoMinify }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cleanCssMinify }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: [MinimizerPlugin.cssnanoMinify, customMinify] }),
    ],
  },
};
