import CssMinimizerPlugin from 'css-minimizer-webpack-plugin';
import { customMinify } from './custom.mjs';

export default {
  optimization: {
    minimizer: [
      new CssMinimizerPlugin({ minify: CssMinimizerPlugin.lightningCssMinify, minimizerOptions: { targets: {} } }),
      new CssMinimizerPlugin({ minify: CssMinimizerPlugin.esbuildMinify }),
      new CssMinimizerPlugin({ minify: CssMinimizerPlugin.swcMinify }),
      new CssMinimizerPlugin({ minify: CssMinimizerPlugin.cssoMinify }),
      new CssMinimizerPlugin({ minify: CssMinimizerPlugin.cleanCssMinify }),
      new CssMinimizerPlugin({ minify: [CssMinimizerPlugin.cssnanoMinify, customMinify] }),
    ],
  },
};
