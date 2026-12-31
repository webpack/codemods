import { CleanWebpackPlugin as Clean } from "clean-webpack-plugin";
import type { Configuration } from "webpack";

const config: Configuration = {
  output: { filename: "[name].js" },
  plugins: [new Clean({ cleanOnceBeforeBuildPatterns: ["**/*", "!dll/**", "!*.json"] })] as Configuration["plugins"],
};

export default config;
