import type { Configuration } from "webpack";

const config: Configuration = {
  module: {
    rules: [{ test: /\.png$/, loader: "url-loader", options: { limit: 4096 } }],
  },
};

export default config;
