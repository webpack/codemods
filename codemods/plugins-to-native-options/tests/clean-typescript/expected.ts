import type { Configuration } from "webpack";

const config: Configuration = {
  output: { clean: { keep: (file) => file.startsWith("dll/") || (!file.includes("/") && file.endsWith(".json")) }, filename: "[name].js" },
};

export default config;
