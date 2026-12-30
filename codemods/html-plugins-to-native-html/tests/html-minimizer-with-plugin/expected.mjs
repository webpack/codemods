import MinimizerPlugin from "minimizer-webpack-plugin";

export default {
  output: {
    html: { title: "App" },
    htmlFilename: "index.html",
  },
  experiments: {
    html: true,
  },
  optimization: {
    minimizer: ["...", new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser, minimizerOptions: { collapseWhitespace: false } })],
  },
};
