import type { Configuration } from "webpack";
import nodeExternals from "webpack-node-externals";
import TsconfigPathsPlugin from "tsconfig-paths-webpack-plugin";

const config: Configuration = {
  externals: [nodeExternals() as any],
  resolve: {
    plugins: [new TsconfigPathsPlugin() as any],
  },
};

export default config;
