import CssMinimizerPlugin from "css-minimizer-webpack-plugin";
import type { Configuration } from "webpack";

const config: Configuration = {
  optimization: { minimizer: [new CssMinimizerPlugin({ parallel: false })] },
};

export default config;
