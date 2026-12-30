import type { Configuration } from "webpack";
import CopyPlugin from "copy-webpack-plugin";

const config: Configuration = {
  output: {},
  plugins: [
    new CopyPlugin({
      patterns: [{ from: "public", transform: (content: Buffer) => content.toString() }],
    }) as any,
  ],
};

export default config;
