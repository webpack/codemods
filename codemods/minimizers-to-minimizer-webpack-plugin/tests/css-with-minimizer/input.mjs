import Minimizer from "minimizer-webpack-plugin";
import CssMinimizerPlugin from "css-minimizer-webpack-plugin";

export default {
  optimization: { minimizer: [new Minimizer(), new CssMinimizerPlugin()] },
};
