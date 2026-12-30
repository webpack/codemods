import Minimizer from "minimizer-webpack-plugin";

export default {
  optimization: { minimizer: [new Minimizer(), new Minimizer({ test: /\.css(\?.*)?$/i, minify: Minimizer.cssnanoMinify })] },
};
