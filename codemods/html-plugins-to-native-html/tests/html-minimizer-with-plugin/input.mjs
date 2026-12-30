import HtmlMinimizerPlugin from "html-minimizer-webpack-plugin";
import HtmlWebpackPlugin from "html-webpack-plugin";

export default {
  plugins: [new HtmlWebpackPlugin({ title: "App" })],
  optimization: {
    minimizer: ["...", new HtmlMinimizerPlugin({ minimizerOptions: { collapseWhitespace: false } })],
  },
};
