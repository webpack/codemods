const isProd = process.env.NODE_ENV === "production";
const assetsPath = require("./utils").assetsPath;
const dir = "static";

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, type: "asset/resource", generator: { filename: "[path][name][ext]?[hash]" } },
      { test: /\.b$/, type: "asset/resource", generator: { filename: isProd ? "[contenthash:8][ext]" : "[path][name][ext]" } },
      { test: /\.c$/, type: "asset", parser: { dataUrlCondition: { maxSize: 10000 } }, generator: { filename: assetsPath("img/[name].[hash:7][ext]") } },
      { test: /\.d$/, type: "asset/resource", generator: { filename: `${dir}/[name][ext]` } },
      { test: /\.e$/, type: "asset/resource", generator: { filename: dir + "/[name][ext]" } },
      { test: /\.f$/, type: "asset/resource", generator: { filename: "LICENSE" } },
      { test: /\.g$/, type: "asset/resource", generator: { filename: "[name].[contenthash][ext][query]" } },
    ],
  },
};
