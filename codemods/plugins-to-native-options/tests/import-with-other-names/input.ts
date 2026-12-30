import TsconfigPathsPlugin, { type TsconfigPathsPluginOptions } from "tsconfig-paths-webpack-plugin";

export const options: TsconfigPathsPluginOptions = {};

export default {
  resolve: { plugins: [new TsconfigPathsPlugin()] },
};
