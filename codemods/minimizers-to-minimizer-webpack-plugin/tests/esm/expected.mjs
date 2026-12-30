import MinimizerPlugin from 'minimizer-webpack-plugin';

export default {
  optimization: {
    minimizer: ['...', new MinimizerPlugin({ minify: MinimizerPlugin.swcMinify })],
  },
};
