import nodeExternals from "webpack-node-externals";
import { TsconfigPathsPlugin } from "tsconfig-paths-webpack-plugin";

export default {
  externals: nodeExternals(),
  resolve: { plugins: [new TsconfigPathsPlugin({})] },
};
