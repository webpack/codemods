import type { Configuration } from "webpack";
import TerserPlugin, { type MinimizerOptions } from "terser-webpack-plugin";

const minimizer: TerserPlugin = new TerserPlugin({ terserOptions: {} } as any);

export const config: Configuration = { optimization: { minimizer: [minimizer] } };
