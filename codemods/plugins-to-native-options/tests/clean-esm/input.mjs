import { CleanWebpackPlugin } from "clean-webpack-plugin";
import webpack from "webpack";

export default {
  entry: "./src/index.js",
  plugins: [new CleanWebpackPlugin(), new webpack.ProgressPlugin()],
};
