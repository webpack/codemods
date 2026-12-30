import type { Configuration } from "webpack";

const config: Configuration = {
  externalsPresets: { nodeModules: true },
  resolve: {
    tsconfig: true,
  },
};

export default config;
