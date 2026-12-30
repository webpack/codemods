import TerserWebpackPlugin from 'terser-webpack-plugin';

export default {
  optimization: {
    minimizer: ['...', new TerserWebpackPlugin({ minify: TerserWebpackPlugin.swcMinify })],
  },
};
