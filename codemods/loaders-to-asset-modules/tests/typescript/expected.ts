import type { Configuration } from "webpack";

const config: Configuration = {
  module: {
    rules: [{ test: /\.png$/, type: "asset", parser: { dataUrlCondition: { maxSize: 4096 } } }],
  },
};

export default config;
