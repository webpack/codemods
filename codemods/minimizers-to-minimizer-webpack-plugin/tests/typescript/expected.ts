import type { Configuration } from "webpack";
import MinimizerPlugin, { type MinimizerOptions } from "minimizer-webpack-plugin";

const minimizer: MinimizerPlugin = new MinimizerPlugin({ minimizerOptions: {} } as any);

export const config: Configuration = { optimization: { minimizer: [minimizer] } };
